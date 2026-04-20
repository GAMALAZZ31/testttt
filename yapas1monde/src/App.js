import { useState, useEffect, useRef } from "react";

const FIREBASE_URL = "https://ya-pas-1-monde-default-rtdb.europe-west1.firebasedatabase.app";
const ROOM = "global";

async function fbGet(path) {
  try {
    const r = await fetch(`${FIREBASE_URL}/${path}.json`);
    if (!r.ok) return null;
    return r.json();
  } catch { return null; }
}

async function fbSet(path, data) {
  try {
    await fetch(`${FIREBASE_URL}/${path}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  } catch {}
}

function fbListen(path, cb) {
  const es = new EventSource(`${FIREBASE_URL}/${path}.json`);
  es.addEventListener("put", e => {
    try { cb(JSON.parse(e.data).data); } catch {}
  });
  return () => es.close();
}

const CATEGORIES = [
  { id: "foot",     emoji: "⚽", label: "Foot" },
  { id: "fifa",     emoji: "🎮", label: "FIFA" },
  { id: "basket",   emoji: "🏀", label: "Basket" },
  { id: "tennis",   emoji: "🎾", label: "Tennis" },
  { id: "ping",     emoji: "🏓", label: "Ping-pong" },
  { id: "course",   emoji: "🏃", label: "Course" },
  { id: "billiard", emoji: "🎱", label: "Billard" },
  { id: "darts",    emoji: "🎯", label: "Fléchettes" },
  { id: "echecs",   emoji: "♟️", label: "Échecs" },
  { id: "bowling",  emoji: "🎳", label: "Bowling" },
  { id: "autre",    emoji: "✏️", label: "Autre" },
];

const C = {
  orange: "#FF6B35", blue: "#00C2FF", pink: "#FF0060",
  bg: "#080808", card: "#111111", border: "#1e1e1e",
};

const genId = () => Math.random().toString(36).slice(2, 9);

function ScoreBtn({ val, idx, player, canEdit, onScore }) {
  const color = player === 1 ? C.orange : C.blue;
  const sel = val === player;
  return (
    <button onClick={() => canEdit && onScore(idx, player)} style={{
      width: 34, height: 34, borderRadius: "50%",
      border: `2px solid ${sel ? color : "#2a2a2a"}`,
      background: sel ? color : "transparent",
      color: sel ? "#fff" : "#444",
      fontWeight: 800, fontSize: 13,
      cursor: canEdit ? "pointer" : "default",
      display: "flex", alignItems: "center", justifyContent: "center",
      flexShrink: 0, opacity: !sel && !canEdit ? 0.2 : 1,
      transition: "all 0.1s",
    }}>{player}</button>
  );
}

function ChallengeCard({ ch, me, onUpdate, onDelete }) {
  const cat = CATEGORIES.find(c => c.id === ch.category) || CATEGORIES[0];
  const label = ch.category === "autre" && ch.customLabel ? ch.customLabel : cat.label;
  const p1w = ch.scores.filter(s => s === 1).length;
  const p2w = ch.scores.filter(s => s === 2).length;
  const winner = p1w >= 3 ? 1 : p2w >= 3 ? 2 : null;
  const isOwner = ch.challenger === me;
  const isTarget = ch.target === me;
  const canScore = isOwner && ch.status === "accepted";

  const upd = patch => onUpdate({ ...ch, ...patch });
  const handleScore = (idx, p) => {
    if (!canScore) return;
    const s = [...ch.scores];
    s[idx] = s[idx] === p ? null : p;
    upd({ scores: s });
  };

  const statusColor = { pending: "#666", accepted: C.orange, refused: "#ff4444" }[ch.status];
  const statusLabel = { pending: "⏳ En attente", accepted: "✅ Accepté", refused: "❌ Refusé" }[ch.status];

  return (
    <div style={{
      background: C.card,
      border: `1px solid ${winner ? (winner === 1 ? C.orange : C.blue) : C.border}`,
      borderRadius: 16, padding: "16px",
      boxShadow: winner ? `0 0 24px ${winner === 1 ? "#FF6B3512" : "#00C2FF12"}` : "none",
      marginBottom: 10,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 6, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
          {isOwner ? (
            <select value={ch.category} onChange={e => upd({ category: e.target.value })}
              style={{ background: "#1a1a1a", border: "1px solid #2a2a2a", color: "#fff", borderRadius: 8, padding: "3px 6px", fontSize: 12 }}>
              {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
            </select>
          ) : (
            <span style={{ fontSize: 13, fontWeight: 700 }}>{cat.emoji} {label}</span>
          )}
          {ch.category === "autre" && isOwner && (
            <input placeholder="Nom..." value={ch.customLabel || ""} onChange={e => upd({ customLabel: e.target.value })}
              style={{ background: "#1a1a1a", border: "1px solid #333", color: "#fff", borderRadius: 8, padding: "3px 7px", fontSize: 12, width: 85, outline: "none" }} />
          )}
          <span style={{ fontSize: 11, color: statusColor, fontWeight: 700 }}>{statusLabel}</span>
        </div>
        {isOwner && (
          <button onClick={() => onDelete(ch.id)}
            style={{ background: "transparent", border: "none", color: "#333", cursor: "pointer", fontSize: 16, padding: "0 4px" }}>✕</button>
        )}
      </div>

      <div style={{ background: "#0d0d0d", border: "1px solid #1a1a1a", borderRadius: 8, padding: "7px 10px", marginBottom: 12 }}>
        {isOwner ? (
          <input placeholder={`Y'a pas 1 monde où tu me bats au ${label}...`}
            value={ch.phrase} onChange={e => upd({ phrase: e.target.value })}
            style={{ width: "100%", background: "transparent", border: "none", color: "#777", fontStyle: "italic", fontSize: 13, outline: "none" }} />
        ) : (
          <span style={{ fontSize: 13, color: "#666", fontStyle: "italic" }}>
            {ch.phrase || `Y'a pas 1 monde où tu me bats au ${label}...`}
          </span>
        )}
      </div>

      {ch.status === "pending" && isTarget && (
        <div style={{ background: "#1a0d00", border: `1px solid ${C.orange}44`, borderRadius: 10, padding: "12px", marginBottom: 12, textAlign: "center" }}>
          <div style={{ fontSize: 14, color: C.orange, fontWeight: 700, marginBottom: 10 }}>
            🔥 <strong>{ch.challenger}</strong> te lance un défi au {label} !
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
            <button onClick={() => upd({ status: "accepted" })} style={{
              background: C.orange, border: "none", borderRadius: 8,
              color: "#fff", fontWeight: 800, fontSize: 13, padding: "8px 20px", cursor: "pointer",
            }}>✅ Accepter</button>
            <button onClick={() => upd({ status: "refused" })} style={{
              background: "#1e1e1e", border: "1px solid #333", borderRadius: 8,
              color: "#888", fontWeight: 700, fontSize: 13, padding: "8px 20px", cursor: "pointer",
            }}>❌ Refuser</button>
          </div>
        </div>
      )}

      {ch.status === "pending" && !isTarget && !isOwner && (
        <div style={{ color: "#444", fontSize: 12, textAlign: "center", fontStyle: "italic", marginBottom: 12 }}>
          En attente de {ch.target}...
        </div>
      )}

      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: ch.status === "accepted" ? 12 : 0 }}>
        <div style={{ flex: 1 }}>
          {isOwner ? (
            <input placeholder="Joueur 1" value={ch.player1} onChange={e => upd({ player1: e.target.value })}
              style={{ width: "100%", background: "#1a0a00", border: `1px solid ${C.orange}44`, borderRadius: 8, color: C.orange, fontWeight: 700, fontSize: 14, padding: "7px 9px", boxSizing: "border-box", outline: "none" }} />
          ) : (
            <div style={{ background: "#1a0a00", border: `1px solid ${C.orange}44`, borderRadius: 8, color: C.orange, fontWeight: 700, fontSize: 14, padding: "7px 9px" }}>
              {ch.player1 || "Joueur 1"}
            </div>
          )}
          <div style={{ textAlign: "center", color: C.orange, fontWeight: 900, fontSize: 20, marginTop: 2 }}>{p1w}</div>
        </div>
        <div style={{ color: "#2a2a2a", fontWeight: 900, fontSize: 15 }}>VS</div>
        <div style={{ flex: 1 }}>
          {isOwner ? (
            <input placeholder="Joueur 2" value={ch.player2} onChange={e => upd({ player2: e.target.value })}
              style={{ width: "100%", background: "#00090f", border: `1px solid ${C.blue}44`, borderRadius: 8, color: C.blue, fontWeight: 700, fontSize: 14, padding: "7px 9px", boxSizing: "border-box", outline: "none", textAlign: "right" }} />
          ) : (
            <div style={{ background: "#00090f", border: `1px solid ${C.blue}44`, borderRadius: 8, color: C.blue, fontWeight: 700, fontSize: 14, padding: "7px 9px", textAlign: "right" }}>
              {ch.player2 || "Joueur 2"}
            </div>
          )}
          <div style={{ textAlign: "center", color: C.blue, fontWeight: 900, fontSize: 20, marginTop: 2 }}>{p2w}</div>
        </div>
      </div>

      {ch.status === "accepted" && (
        <div style={{ display: "flex", justifyContent: "center", gap: 6 }}>
          {ch.scores.map((score, i) => {
            const done = winner !== null && score === null;
            return (
              <div key={i} style={{ display: "flex", flexDirection: "column", gap: 3, alignItems: "center", opacity: done ? 0.2 : 1 }}>
                <ScoreBtn val={score} idx={i} player={1} canEdit={canScore && !done} onScore={handleScore} />
                <div style={{ width: 2, height: 8, background: "#1e1e1e" }} />
                <ScoreBtn val={score} idx={i} player={2} canEdit={canScore && !done} onScore={handleScore} />
                <div style={{ color: "#2a2a2a", fontSize: 9 }}>M{i+1}</div>
              </div>
            );
          })}
        </div>
      )}

      {winner && ch.status === "accepted" && (
        <div style={{ marginTop: 12, textAlign: "center", fontSize: 13, fontWeight: 900, letterSpacing: 1, textTransform: "uppercase", color: winner === 1 ? C.orange : C.blue }}>
          🏆 {winner === 1 ? (ch.player1 || "Joueur 1") : (ch.player2 || "Joueur 2")} gagne le BO5 !
        </div>
      )}
      {ch.status === "refused" && (
        <div style={{ textAlign: "center", color: "#444", fontSize: 13, marginTop: 10, fontStyle: "italic" }}>
          {ch.target} a refusé le défi 😤
        </div>
      )}

      <div style={{ marginTop: 10, fontSize: 10, color: "#222", textAlign: "right" }}>
        Défi de <span style={{ color: "#333" }}>{ch.challenger}</span>
        {ch.target ? ` → ${ch.target}` : ""}
      </div>
    </div>
  );
}

function Leaderboard({ challenges, members }) {
  const stats = {};
  members.forEach(m => { stats[m] = { wins: 0, losses: 0, played: 0, refused: 0 }; });
  challenges.forEach(ch => {
    if (ch.status === "refused") { if (stats[ch.target]) stats[ch.target].refused++; return; }
    if (ch.status !== "accepted") return;
    const p1w = ch.scores.filter(s => s === 1).length;
    const p2w = ch.scores.filter(s => s === 2).length;
    const wName = p1w >= 3 ? ch.player1 : p2w >= 3 ? ch.player2 : null;
    const lName = wName === ch.player1 ? ch.player2 : wName === ch.player2 ? ch.player1 : null;
    if (wName && stats[wName]) { stats[wName].wins++; stats[wName].played++; }
    if (lName && stats[lName]) { stats[lName].losses++; stats[lName].played++; }
  });
  const sorted = Object.entries(stats).sort((a, b) => b[1].wins - a[1].wins || a[1].losses - b[1].losses);
  const medals = ["🥇", "🥈", "🥉"];

  return (
    <div style={{ padding: "16px 16px 0" }}>
      <div style={{ fontSize: 11, color: "#333", letterSpacing: 3, textTransform: "uppercase", marginBottom: 12 }}>Classement général</div>
      {sorted.length === 0 && (
        <div style={{ color: "#2a2a2a", textAlign: "center", fontSize: 13, padding: 24, fontStyle: "italic" }}>
          Jouez des défis pour apparaître ici !
        </div>
      )}
      {sorted.map(([name, s], i) => (
        <div key={name} style={{
          background: C.card, border: `1px solid ${i === 0 && s.wins > 0 ? C.orange + "44" : C.border}`,
          borderRadius: 12, padding: "12px 14px", display: "flex", alignItems: "center", gap: 12, marginBottom: 8,
        }}>
          <span style={{ fontSize: 20, width: 26, textAlign: "center" }}>{medals[i] || ""}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: 15, color: i === 0 && s.wins > 0 ? C.orange : "#fff" }}>{name}</div>
            <div style={{ fontSize: 11, color: "#333", marginTop: 1 }}>
              {s.played} défi{s.played !== 1 ? "s" : ""} joué{s.played !== 1 ? "s" : ""}
              {s.refused > 0 ? ` • ${s.refused} refus 😬` : ""}
            </div>
          </div>
          <div>
            <span style={{ color: C.orange, fontWeight: 900, fontSize: 18 }}>{s.wins}V</span>
            <span style={{ color: "#2a2a2a", margin: "0 3px" }}>/</span>
            <span style={{ color: "#444", fontSize: 14 }}>{s.losses}D</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [username, setUsername]   = useState("");
  const [nameInput, setNameInput] = useState("");
  const [room, setRoom]           = useState(null);
  const [tab, setTab]             = useState(0);
  const [connected, setConnected] = useState(false);
  const [showNew, setShowNew]     = useState(false);
  const [target, setTarget]       = useState("");
  const [error, setError]         = useState("");
  const [joining, setJoining]     = useState(false);
  const unsubRef = useRef(null);

  const subscribe = () => {
    if (unsubRef.current) unsubRef.current();
    unsubRef.current = fbListen(`rooms/${ROOM}`, data => {
      if (!data) return;
      const members = Array.isArray(data.members) ? data.members
        : data.members ? Object.values(data.members) : [];
      const challenges = data.challenges
        ? (Array.isArray(data.challenges) ? data.challenges : Object.values(data.challenges)).filter(Boolean)
        : [];
      setRoom({ ...data, members, challenges });
      setConnected(true);
    });
  };

  const saveRoom = async (r) => {
    setRoom(r);
    await fbSet(`rooms/${ROOM}`, r);
  };

  const join = async () => {
    const name = nameInput.trim();
    if (!name) { setError("Entre un pseudo !"); return; }
    setJoining(true);
    setError("");
    let data = await fbGet(`rooms/${ROOM}`);
    const members = data?.members
      ? (Array.isArray(data.members) ? data.members : Object.values(data.members))
      : [];
    const challenges = data?.challenges
      ? (Array.isArray(data.challenges) ? data.challenges : Object.values(data.challenges)).filter(Boolean)
      : [];
    if (!members.includes(name)) members.push(name);
    const updated = { members, challenges, updatedAt: Date.now() };
    await fbSet(`rooms/${ROOM}`, updated);
    setUsername(name);
    setRoom(updated);
    subscribe();
    setJoining(false);
  };

  const addChallenge = () => {
    const ch = {
      id: genId(), challenger: username, target,
      player1: username, player2: target || "",
      category: "foot", customLabel: "", phrase: "",
      scores: [null, null, null, null, null],
      status: target ? "pending" : "accepted",
      createdAt: Date.now(),
    };
    saveRoom({ ...room, challenges: [ch, ...(room.challenges || [])] });
    setShowNew(false); setTarget("");
  };

  const updateChallenge = (upd) => {
    saveRoom({ ...room, challenges: room.challenges.map(c => c.id === upd.id ? upd : c) });
  };

  const deleteChallenge = (id) => {
    saveRoom({ ...room, challenges: room.challenges.filter(c => c.id !== id) });
  };

  const pending = room
    ? (room.challenges || []).filter(c => c.status === "pending" && c.target === username).length
    : 0;

  if (!username) return (
    <div style={{
      minHeight: "100vh", background: C.bg,
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      padding: "0 28px", fontFamily: "'Trebuchet MS', sans-serif", color: "#fff",
    }}>
      <div style={{ textAlign: "center", marginBottom: 52 }}>
        <div style={{ fontSize: 60, marginBottom: 12 }}>🔥</div>
        <div style={{
          fontSize: 28, fontWeight: 900, textTransform: "uppercase", letterSpacing: -1,
          background: `linear-gradient(135deg, ${C.orange}, ${C.pink}, ${C.blue})`,
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
        }}>Y'a pas 1 monde où</div>
        <div style={{ fontSize: 11, color: "#2a2a2a", letterSpacing: 4, marginTop: 8 }}>LE JEU DES POTES</div>
      </div>
      <div style={{ width: "100%", maxWidth: 340 }}>
        <input placeholder="Ton pseudo..."
          value={nameInput} onChange={e => setNameInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && join()}
          autoFocus
          style={{
            width: "100%", background: "#111", border: "1px solid #1e1e1e",
            borderRadius: 14, color: "#fff", fontSize: 18, fontWeight: 700,
            padding: "16px 18px", boxSizing: "border-box", outline: "none",
            marginBottom: 12, textAlign: "center",
          }} />
        {error && <div style={{ color: "#ff4444", fontSize: 12, textAlign: "center", marginBottom: 10 }}>{error}</div>}
        <button onClick={join} disabled={joining} style={{
          width: "100%", padding: 17,
          background: joining ? "#222" : `linear-gradient(90deg, ${C.orange}, ${C.pink})`,
          border: "none", borderRadius: 14, color: "#fff",
          fontSize: 17, fontWeight: 900, cursor: joining ? "default" : "pointer",
        }}>
          {joining ? "Connexion..." : "Entrer 🚀"}
        </button>
        <div style={{ textAlign: "center", fontSize: 11, color: "#222", marginTop: 14 }}>
          Pas de compte requis • Partage juste le lien
        </div>
      </div>
    </div>
  );

  if (!room) return (
    <div style={{
      minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center",
      justifyContent: "center", fontFamily: "'Trebuchet MS', sans-serif", color: "#444",
    }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 36, marginBottom: 16 }}>🔥</div>
        <div>Connexion en cours...</div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "'Trebuchet MS', sans-serif", color: "#fff", paddingBottom: 100 }}>

      <div style={{ background: `linear-gradient(135deg, ${C.orange}, ${C.pink}, ${C.blue})`, padding: "18px 16px 14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 900, textTransform: "uppercase" }}>Y'a pas 1 monde où 🔥</div>
            <div style={{ fontSize: 12, opacity: 0.75, marginTop: 3 }}>
              {username} • {(room.members || []).length} joueur{(room.members || []).length > 1 ? "s" : ""}
            </div>
          </div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.65)", paddingTop: 4 }}>
            {connected ? "🟢 En direct" : "⏳..."}
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
          {(room.members || []).map(m => (
            <div key={m} style={{
              background: m === username ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.14)",
              borderRadius: 20, padding: "3px 10px", fontSize: 11, fontWeight: m === username ? 900 : 600,
            }}>{m}</div>
          ))}
        </div>
      </div>

      {pending > 0 && (
        <div style={{
          margin: "12px 16px 0", background: "#1a0800",
          border: `1px solid ${C.orange}55`, borderRadius: 12,
          padding: "10px 14px", display: "flex", alignItems: "center", gap: 10,
        }}>
          <span style={{ fontSize: 22 }}>🔥</span>
          <span style={{ fontSize: 13, color: C.orange, fontWeight: 700 }}>
            {pending} défi{pending > 1 ? "s" : ""} en attente de ta réponse !
          </span>
        </div>
      )}

      <div style={{ display: "flex", margin: "14px 16px 0", gap: 6 }}>
        {["🔥 Défis", "🏆 Classement"].map((t, i) => (
          <button key={i} onClick={() => setTab(i)} style={{
            flex: 1, padding: "10px 0",
            background: tab === i ? "#fff" : "#111",
            border: `1px solid ${tab === i ? "#fff" : "#1e1e1e"}`,
            borderRadius: 10, color: tab === i ? "#000" : "#444",
            fontWeight: 800, fontSize: 13, cursor: "pointer",
          }}>{t}</button>
        ))}
      </div>

      {tab === 0 && (
        <div style={{ padding: "14px 16px 0" }}>
          {showNew ? (
            <div style={{ background: "#141414", border: `1px solid ${C.orange}33`, borderRadius: 14, padding: 16, marginBottom: 10 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: C.orange, marginBottom: 12 }}>🔥 Lancer un défi</div>
              <div style={{ fontSize: 12, color: "#444", marginBottom: 6 }}>Défier un joueur (optionnel)</div>
              <select value={target} onChange={e => setTarget(e.target.value)} style={{
                width: "100%", background: "#1a1a1a", border: "1px solid #2a2a2a",
                borderRadius: 8, color: "#fff", padding: "10px 12px", fontSize: 14,
                marginBottom: 12, boxSizing: "border-box",
              }}>
                <option value="">— Défi ouvert —</option>
                {(room.members || []).filter(m => m !== username).map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={addChallenge} style={{
                  flex: 1, padding: "12px 0",
                  background: `linear-gradient(90deg, ${C.orange}, ${C.pink})`,
                  border: "none", borderRadius: 10, color: "#fff", fontWeight: 900, fontSize: 14, cursor: "pointer",
                }}>{target ? `Défier ${target} 🔥` : "Créer le défi 🔥"}</button>
                <button onClick={() => { setShowNew(false); setTarget(""); }} style={{
                  padding: "12px 14px", background: "#1a1a1a", border: "1px solid #2a2a2a",
                  borderRadius: 10, color: "#666", fontWeight: 700, fontSize: 14, cursor: "pointer",
                }}>✕</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowNew(true)} style={{
              width: "100%", padding: 14, background: "transparent",
              border: "2px dashed #1e1e1e", borderRadius: 14, color: "#444",
              fontSize: 14, fontWeight: 700, cursor: "pointer", marginBottom: 10,
            }}>+ Lancer un défi</button>
          )}

          {(room.challenges || []).length === 0 && !showNew && (
            <div style={{ color: "#2a2a2a", textAlign: "center", fontSize: 13, padding: 32, fontStyle: "italic" }}>
              Aucun défi pour l'instant...<br />Montre qui est le patron 💪
            </div>
          )}

          {(room.challenges || []).map(ch => (
            <ChallengeCard key={ch.id} ch={ch} me={username}
              onUpdate={updateChallenge} onDelete={deleteChallenge} />
          ))}
        </div>
      )}

      {tab === 1 && (
        <Leaderboard challenges={room.challenges || []} members={room.members || []} />
      )}
    </div>
  );
}
