import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "checkIn", type: "function", stateMutability: "nonpayable", inputs: [{ name: "mood", type: "string" }, { name: "note", type: "string" }, { name: "vibe", type: "uint8" }], outputs: [] },
  { name: "getLatestMood", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ name: "mood", type: "string" }, { name: "note", type: "string" }, { name: "vibe", type: "uint8" }, { name: "timestamp", type: "uint256" }] },
  { name: "getMyMoods", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ name: "moods", type: "string[]" }, { name: "notes", type: "string[]" }, { name: "vibes", type: "uint8[]" }, { name: "timestamps", type: "uint256[]" }] },
  { name: "getRecentParticipants", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "", type: "address[]" }] },
  { name: "canCheckIn", type: "function", stateMutability: "view", inputs: [{ name: "user", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalCheckins", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "lastCheckin", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#e879f9";
const MOODS = ["😢 Terrible", "😞 Bad", "😐 Okay", "😊 Good", "🤩 Amazing"];
const VIBES = [1, 2, 3, 4, 5];
const VIBE_COLORS = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#a855f7"];

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"feed" | "checkin" | "profile">("feed");
  const [mood, setMood] = useState("");
  const [note, setNote] = useState("");
  const [vibe, setVibe] = useState<number>(3);
  const [lookupAddr, setLookupAddr] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  const { data: canCheckIn, refetch: refetchCan } = useReadContract({ address: ADDR, abi: ABI, functionName: "canCheckIn", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: totalData } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalCheckins" });
  const { data: recentData, refetch: refetchRecent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecentParticipants", args: [BigInt(20)] });
  const { data: myMoods, refetch: refetchMy } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyMoods", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: lookupMood } = useReadContract({ address: ADDR, abi: ABI, functionName: "getLatestMood", args: lookupAddr.startsWith("0x") && lookupAddr.length === 42 ? [lookupAddr as `0x${string}`] : undefined, query: { enabled: lookupAddr.length === 42 } });

  useEffect(() => {
    if (isSuccess) { refetchCan(); refetchRecent(); refetchMy(); setMood(""); setNote(""); setVibe(3); setTxHash(undefined); }
  }, [isSuccess]);

  function doCheckIn() {
    if (!mood || !vibe) return;
    writeContract({ address: ADDR, abi: ABI, functionName: "checkIn", args: [mood, note, vibe] }, { onSuccess: (h) => setTxHash(h) });
  }

  const moods = (myMoods as any)?.[0] ?? [];
  const notes = (myMoods as any)?.[1] ?? [];
  const vibes = (myMoods as any)?.[2] ?? [];
  const timestamps = (myMoods as any)?.[3] ?? [];
  const recent = (recentData as any) ?? [];

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>💍 MoodRing</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalData?.toString() ?? "0"} total check-ins</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["feed", "checkin", "profile"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: "8px", borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#fff" : "#94a3b8", fontWeight: 600, fontSize: 13, textTransform: "capitalize" }}>{t === "checkin" ? "Check In" : t}</button>
          ))}
        </div>

        {tab === "feed" && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Look up someone's mood</div>
              <input value={lookupAddr} onChange={e => setLookupAddr(e.target.value)} placeholder="0x... address" style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "8px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
              {lookupMood && (
                <div style={{ marginTop: 10, background: "#1e293b", borderRadius: 10, padding: 14 }}>
                  <div style={{ fontSize: 24, marginBottom: 6 }}>{MOODS[(lookupMood as any)[2] - 1]}</div>
                  <div style={{ fontSize: 14, color: "#e2e8f0", marginBottom: 4 }}>"{(lookupMood as any)[0]}"</div>
                  {(lookupMood as any)[1] && <div style={{ fontSize: 12, color: "#64748b" }}>{(lookupMood as any)[1]}</div>}
                  <div style={{ fontSize: 11, color: "#475569", marginTop: 6 }}>{formatDistanceToNow(Number((lookupMood as any)[3]))}</div>
                </div>
              )}
            </div>
            <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 10 }}>Recent participants ({recent.length})</div>
            {recent.map((addr: string, i: number) => (
              <div key={i} onClick={() => setLookupAddr(addr)} style={{ background: "#1e293b", borderRadius: 8, padding: "10px 14px", marginBottom: 8, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 18 }}>💍</span>
                <span style={{ color: ACCENT, fontSize: 13 }}>{shortAddr(addr)}</span>
              </div>
            ))}
          </div>
        )}

        {tab === "checkin" && (
          <div>
            {!address ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>Connect wallet to check in</div>
            ) : canCheckIn === false ? (
              <div style={{ textAlign: "center", background: "#1e293b", borderRadius: 12, padding: 24, color: "#94a3b8" }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>⏳</div>
                <div>You already checked in. Come back in ~12 hours!</div>
              </div>
            ) : (
              <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 10 }}>How are you feeling?</div>
                  <div style={{ display: "flex", gap: 8 }}>
                    {VIBES.map(v => (
                      <button key={v} onClick={() => setVibe(v)} style={{ flex: 1, padding: "12px 4px", borderRadius: 8, border: "2px solid", borderColor: vibe === v ? VIBE_COLORS[v-1] : "#334155", background: vibe === v ? VIBE_COLORS[v-1] + "22" : "transparent", cursor: "pointer", fontSize: 20 }}>
                        {["😢","😞","😐","😊","🤩"][v-1]}
                      </button>
                    ))}
                  </div>
                  {vibe > 0 && <div style={{ textAlign: "center", marginTop: 8, color: VIBE_COLORS[vibe-1], fontSize: 13 }}>{MOODS[vibe-1]}</div>}
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>In one word, today is...</div>
                  <input value={mood} onChange={e => setMood(e.target.value)} placeholder="e.g. productive, tired, hopeful" maxLength={50} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Note (optional)</div>
                  <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="What's on your mind today?" rows={3} maxLength={200} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box" }} />
                </div>
                <button onClick={doCheckIn} disabled={!mood || !vibe || isPending} style={{ width: "100%", padding: "12px", background: mood && vibe ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: mood && vibe ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Checking in..." : isSuccess ? "✅ Done!" : "Check In Today"}
                </button>
              </div>
            )}
          </div>
        )}

        {tab === "profile" && (
          <div>
            {!address ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>Connect wallet to see your history</div>
            ) : moods.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No check-ins yet. Start today!</div>
            ) : (
              <div>
                <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 12 }}>Your mood history ({moods.length} entries)</div>
                {[...Array(moods.length)].map((_, i) => {
                  const idx = moods.length - 1 - i;
                  const v = vibes[idx];
                  return (
                    <div key={i} style={{ background: "#1e293b", borderRadius: 10, padding: "12px 14px", marginBottom: 8, borderLeft: `3px solid ${VIBE_COLORS[v-1]}` }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontSize: 18 }}>{["😢","😞","😐","😊","🤩"][v-1]}</span>
                          <span style={{ color: "#e2e8f0", fontWeight: 600 }}>{moods[idx]}</span>
                        </div>
                        <span style={{ fontSize: 11, color: "#475569" }}>{formatDistanceToNow(Number(timestamps[idx]))}</span>
                      </div>
                      {notes[idx] && <div style={{ marginTop: 6, fontSize: 12, color: "#64748b" }}>{notes[idx]}</div>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
