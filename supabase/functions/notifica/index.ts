// Edge Function "notifica" (Supabase), versione pubblicata il 19/12/2026.
// Deploy con verify_jwt = false: fa da sola il controllo (token utente, oppure segreto x-cron per promemoria ed eventi programmati).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const APP = "Always On Cerulea";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

// shortcut: le chiavi VAPID sono già in app_secrets; se la tabella viene svuotata vanno rigenerate (webpush.generateVAPIDKeys) e i dispositivi riattivati.
async function segreti(chiavi: string[]) {
  const { data } = await admin.from("app_secrets").select("key,value").in("key", chiavi);
  return Object.fromEntries((data ?? []).map((r) => [r.key, r.value as string]));
}
async function chiavi() {
  const v = await segreti(["vapid_public", "vapid_private"]);
  if (!v.vapid_public || !v.vapid_private) throw new Error("chiavi VAPID mancanti in app_secrets");
  return { pub: v.vapid_public, priv: v.vapid_private };
}

async function invia(userId: string, payload: Record<string, unknown>) {
  const { pub, priv } = await chiavi();
  webpush.setVapidDetails("mailto:master@always-on-cerulea.app", pub, priv);
  const { data: subs } = await admin.from("push_subscriptions").select("*").eq("user_id", userId);
  let inviate = 0;
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify(payload),
        { TTL: 60 * 60 * 6 },
      );
      inviate++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await admin.from("push_subscriptions").delete().eq("id", s.id);
      else console.error("push fallita", code, String(e));
    }
  }
  return inviate;
}

const giornoRoma = (giorniFa = 0) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(Date.now() - giorniFa * 864e5);

// Promemoria serale (chiamato da pg_cron con il segreto in x-cron): a chi non ha ancora giocato il minigioco di oggi
async function promemoria() {
  const oggi = giornoRoma(), ieri = giornoRoma(1);
  const [{ data: eroi }, { data: mini }] = await Promise.all([
    admin.from("heroes").select("id, player_id").is("pausa_dal", null), // chi è in pausa non riceve il promemoria
    admin.from("minigiochi").select("hero_id, giorno, serie").gte("giorno", ieri),
  ]);
  const perGiocatore = new Map<string, number>(); // giocatore -> serie più lunga a rischio
  for (const h of eroi ?? []) {
    const suoi = (mini ?? []).filter((m) => m.hero_id === h.id);
    if (suoi.some((m) => m.giorno === oggi)) continue;
    const serie = suoi.find((m) => m.giorno === ieri)?.serie ?? 0;
    perGiocatore.set(h.player_id, Math.max(perGiocatore.get(h.player_id) ?? 0, serie));
  }
  let inviate = 0;
  for (const [player, serie] of perGiocatore) {
    inviate += await invia(player, serie
      ? { title: `🔥 Serie di ${serie} ${serie === 1 ? "giorno" : "giorni"}`, body: "Non perderla! Il minigioco di oggi ti aspetta fino a mezzanotte.", url: "/" }
      : { title: "Il minigioco del giorno ti aspetta", body: "Un tentativo al giorno: oggi potrebbe esserci una gemma per te.", url: "/" });
  }
  return { giocatori: perGiocatore.size, inviate };
}

// Eventi programmati appena partiti (chiamato da pg_cron): avvisa il giocatore di ognuno
async function programmati(ids: string[]) {
  const { data: evs } = await admin.from("events").select("id, luogo, scenario, heroes(player_id)").in("id", ids);
  let inviate = 0;
  for (const ev of evs ?? []) inviate += await invia(ev.heroes.player_id, avvisoEvento(ev));
  return { eventi: evs?.length ?? 0, inviate };
}
const avvisoEvento = (ev: { id: string; luogo: string | null; scenario: string }) =>
  ({ title: ev.luogo ? `📍 ${ev.luogo}` : "Nuova avventura!", body: ev.scenario.slice(0, 140), url: `/?evento=${ev.id}` });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    if (body.action === "chiave") return json({ publicKey: (await chiavi()).pub });

    if (body.action === "promemoria" || body.action === "programmati") {
      const { cron_secret } = await segreti(["cron_secret"]);
      if (!cron_secret || req.headers.get("x-cron") !== cron_secret) return json({ error: "non autorizzato" }, 403);
      return json(body.action === "promemoria" ? await promemoria() : await programmati(body.eventi ?? []));
    }

    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const { data: u } = await admin.auth.getUser(token);
    const me = u?.user?.id;
    if (!me) return json({ error: "non autenticato" }, 401);

    if (body.action === "prova") {
      const n = await invia(me, { title: APP, body: "Le notifiche funzionano! ⚔️", url: "/" });
      return json({ inviate: n });
    }

    // Tesoro trovato: lo chiama l'app di chi l'ha trovato; il master viene avvisato una volta sola
    if (body.action === "tesoro") {
      const { data: t } = await admin.from("tesori").select("descrizione, trovato_da, avvisato, campaigns(master_id, name)").eq("campaign_id", body.campaign_id).maybeSingle();
      if (!t?.trovato_da || t.avvisato) return json({ inviate: 0 });
      const { data: h } = await admin.from("heroes").select("name, player_id").eq("id", t.trovato_da).single();
      if (h?.player_id !== me) return json({ error: "non autorizzato" }, 403);
      await admin.from("tesori").update({ avvisato: true }).eq("campaign_id", body.campaign_id);
      return json({ inviate: await invia(t.campaigns.master_id, { title: "🗝️ Tesoro trovato!", body: `${h.name} ha trovato ${t.descrizione} (${t.campaigns.name})`, url: `/#/c/${body.campaign_id}/mappa` }) });
    }

    // Bestia abbattuta: lo chiama l'app di chi ha dato il colpo finale; avvisa master e compagni una volta sola
    if (body.action === "bestia_abbattuta") {
      const { data: b } = await admin.from("bestie").select("id, nome, campaign_id, stato, finale, avvisata, campaigns(master_id, name)").eq("id", body.bestia_id).maybeSingle();
      if (!b || b.stato !== "sconfitta" || b.avvisata) return json({ inviate: 0 });
      const { data: eroi } = await admin.from("heroes").select("id, name, player_id").eq("campaign_id", b.campaign_id);
      const eroe = (eroi ?? []).find((h) => h.id === b.finale);
      if (eroe?.player_id !== me) return json({ error: "non autorizzato" }, 403);
      await admin.from("bestie").update({ avvisata: true }).eq("id", b.id);
      const titolo = `🏆 ${b.nome} è stata abbattuta!`, url = `/#/c/${b.campaign_id}/avventure`;
      let inviate = await invia(b.campaigns.master_id, { title: titolo, body: `${b.campaigns.name}: colpo finale di ${eroe.name}. Il bottino è già nelle schede.`, url: `/#/c/${b.campaign_id}/mappa` });
      for (const p of new Set((eroi ?? []).map((h) => h.player_id).filter((p) => p !== me))) {
        inviate += await invia(p, { title: titolo, body: `Colpo finale di ${eroe.name}: +5 gemme e +1 chiave per te!`, url });
      }
      return json({ inviate });
    }

    // Falò: lo chiama l'app di chi ha scritto o donato, una volta sola per voce. Un dono avvisa chi lo riceve;
    // un messaggio avvisa tutti, ma solo se il falò taceva da 10 minuti (una chiacchierata non fa squillare ogni riga).
    if (body.action === "falo") {
      const { data: f } = await admin.from("falo").select("*, campaigns(master_id, name)").eq("id", body.id).maybeSingle();
      if (!f || f.avvisato) return json({ inviate: 0 });
      const { data: eroi } = await admin.from("heroes").select("id, name, player_id").eq("campaign_id", f.campaign_id);
      const autore = (eroi ?? []).find((h) => h.id === f.hero_id);
      if ((f.hero_id ? autore?.player_id : f.campaigns.master_id) !== me) return json({ error: "non autorizzato" }, 403);
      const { data: presa } = await admin.from("falo").update({ avvisato: true }).eq("id", f.id).eq("avvisato", false).select("id");
      if (!presa?.length) return json({ inviate: 0 });
      const nome = autore?.name ?? "Il master", url = `/#/c/${f.campaign_id}/falo`;
      if (f.dono) {
        const chi = (eroi ?? []).find((h) => h.id === f.a_hero_id);
        if (!chi) return json({ inviate: 0 });
        const NOMI: Record<string, [string, string]> = { gemme: ["gemma", "gemme"], spuntini: ["spuntino", "spuntini"], pasti: ["pasto", "pasti"], bombe: ["bomba", "bombe"] };
        const [k, v] = Object.entries(f.dono)[0];
        const cosa = k === "oggetti_add" ? (v as string[])[0] : `${v} ${NOMI[k]?.[v === 1 ? 0 : 1] ?? k}`;
        return json({ inviate: await invia(chi.player_id, { title: `🎁 Un dono da ${nome}`, body: `Per ${chi.name}: ${cosa}.${f.testo ? ` «${f.testo.slice(0, 100)}»` : ""}`, url }) });
      }
      const { count } = await admin.from("falo").select("id", { count: "exact", head: true }).eq("campaign_id", f.campaign_id).is("dono", null)
        .lt("created_at", f.created_at).gte("created_at", new Date(Date.parse(f.created_at) - 10 * 60e3).toISOString());
      if (count) return json({ inviate: 0 });
      let inviate = 0;
      for (const p of new Set([f.campaigns.master_id, ...(eroi ?? []).map((h) => h.player_id)])) {
        if (p !== me) inviate += await invia(p, { title: `🔥 ${nome} al falò`, body: `${f.campaigns.name}: ${f.testo.slice(0, 140)}`, url });
      }
      return json({ inviate });
    }

    // Strada, bestia, bottega, saldi o dungeon: lo chiama il master, avvisa tutti i giocatori della campagna
    if (body.action === "gruppo") {
      const { data: c } = await admin.from("campaigns").select("master_id, name").eq("id", body.campaign_id).single();
      if (c?.master_id !== me) return json({ error: "non autorizzato" }, 403);
      let payload: Record<string, unknown>;
      if (body.tipo === "strada") payload = { title: "🧭 Dove va il gruppo?", body: `${c.name}: il master propone delle strade, vota la tua.`, url: `/#/c/${body.campaign_id}/avventure` };
      else if (body.tipo === "bestia") {
        const { data: b } = await admin.from("bestie").select("nome").eq("campaign_id", body.campaign_id).eq("stato", "viva").maybeSingle();
        payload = { title: `⚔️ Compare ${b?.nome ?? "una bestia"}!`, body: `${c.name}: attaccatela ogni giorno, tutti insieme.`, url: `/#/c/${body.campaign_id}/avventure` };
      } else if (body.tipo === "bottega") {
        const { data: b } = await admin.from("botteghe").select("tipo").eq("campaign_id", body.campaign_id).maybeSingle();
        payload = b?.tipo === "citta"
          ? { title: "🏪 La bottega di città è aperta", body: `${c.name}: c'è merce nuova in vetrina.`, url: `/#/c/${body.campaign_id}/bottega` }
          : { title: "🛒 È arrivato il mercante", body: `${c.name}: il mercante ambulante resta solo per pochi giorni.`, url: `/#/c/${body.campaign_id}/bottega` };
      } else if (body.tipo === "dungeon") {
        const { data: d } = await admin.from("dungeoni").select("nome").eq("campaign_id", body.campaign_id).eq("stato", "aperto").maybeSingle();
        payload = { title: `🗝️ Si apre ${d?.nome ?? "un dungeon"}`, body: `${c.name}: 3 mosse al giorno per esplorarlo. Chi colpisce il boss vince un contenitore di cuori.`, url: `/#/c/${body.campaign_id}/dungeon` };
      } else if (body.tipo === "sessione") {
        const { data: s } = await admin.from("sessioni").select("quando, nota").eq("campaign_id", body.campaign_id).maybeSingle();
        if (!s) return json({ inviate: 0 });
        const giorno = new Date(s.quando).toLocaleString("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
        payload = { title: "📅 Prossima sessione", body: `${c.name}: ${giorno}. ${s.nota ? s.nota + ". " : ""}Ci sarai?`, url: `/#/c/${body.campaign_id}/avventure` };
      } else if (body.tipo === "saldi") {
        payload = { title: "🏷️ Saldi in bottega!", body: `${c.name}: solo oggi tutto a metà prezzo.`, url: `/#/c/${body.campaign_id}/bottega` };
      } else return json({ error: "tipo sconosciuto" }, 400);
      const { data: eroi } = await admin.from("heroes").select("player_id").eq("campaign_id", body.campaign_id);
      let inviate = 0;
      for (const p of new Set((eroi ?? []).map((h) => h.player_id))) inviate += await invia(p, payload);
      return json({ inviate });
    }

    if (body.action === "evento") {
      const { data: ev } = await admin.from("events").select("*, heroes(name, player_id), campaigns(master_id, name)").eq("id", body.event_id).single();
      if (!ev) return json({ error: "evento inesistente" }, 404);
      const master = ev.campaigns.master_id;
      const player = ev.heroes.player_id;
      let target: string, payload: Record<string, unknown>;
      const url = `/?evento=${ev.id}`;
      if (body.tipo === "nuovo" && me === master) {
        target = player;
        payload = avvisoEvento(ev);
      } else if (body.tipo === "risolto" && me === master) {
        target = player;
        payload = { title: "Il master ha risposto", body: (ev.esito ?? "").slice(0, 140), url };
      } else if (body.tipo === "risposta" && me === player) {
        target = master;
        const cosa = ev.stato === "risolto" ? "risolto automaticamente" : "aspetta il tuo verdetto";
        payload = { title: `${ev.heroes.name} ha risposto`, body: `Evento ${cosa}: ${ev.scenario.slice(0, 80)}`, url };
      } else return json({ error: "non autorizzato" }, 403);
      return json({ inviate: await invia(target, payload) });
    }
    return json({ error: "azione sconosciuta" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: String(e) }, 500);
  }
});
