import { useEffect, useMemo, useRef, useState } from "react";

type Status = "idle" | "checking" | "success" | "fail";

export default function KioskScanPage() {
    const inputRef = useRef<HTMLInputElement>(null);

    const [raw, setRaw] = useState("");
    const [status, setStatus] = useState<Status>("idle");
    const [message, setMessage] = useState("กรุณาเปิด Wallet แล้วให้ตู้สแกน");
    const [amount, setAmount] = useState(49);

    const apiUrl = import.meta.env.VITE_API_URL as string;

    const statusBadge = useMemo(() => {
        if (status === "idle") return "พร้อมสแกน";
        if (status === "checking") return "กำลังตรวจสอบ...";
        if (status === "success") return "สำเร็จ ✅";
        return "ไม่สำเร็จ ❌";
    }, [status]);

    // โฟกัสไว้ตลอด (สำคัญสำหรับ Kiosk)
    useEffect(() => {
        const focus = () => inputRef.current?.focus();
        focus();
        const t = setInterval(focus, 500);
        return () => clearInterval(t);
    }, []);

    async function submitScan(payload: string) {
        setStatus("checking");
        setMessage("กำลังตรวจสอบการชำระเงิน...");

        try {
            const orderId = crypto.randomUUID();

            const res = await fetch(`${apiUrl}/api/scan/consumer-qr`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderId, amount, payload }),
            });

            const data = await res.json();

            if (!res.ok) {
                setStatus("fail");
                setMessage(data?.message ?? "ชำระเงินไม่สำเร็จ");
                // รีเซ็ตกลับไปรอสแกนอีกครั้งเร็ว ๆ
                setTimeout(() => {
                    setStatus("idle");
                    setMessage("กรุณาเปิด Wallet แล้วให้ตู้สแกน");
                }, 1500);
                return;
            }

            setStatus("success");
            setMessage(`ชำระเงินสำเร็จ • ref: ${data.paymentRef}`);

            setTimeout(() => {
                setStatus("idle");
                setMessage("กรุณาเปิด Wallet แล้วให้ตู้สแกน");
            }, 2000);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (e: any) {
            setStatus("fail");
            setMessage(e?.message ?? "Network error");
            setTimeout(() => {
                setStatus("idle");
                setMessage("กรุณาเปิด Wallet แล้วให้ตู้สแกน");
            }, 1500);
        }
    }

    return (
        <div style={styles.page}>
            <div style={styles.card}>
                <div style={styles.headerRow}>
                    <div>
                        <div style={styles.title}>Kiosk Wallet Scan</div>
                        <div style={styles.subtitle}>สแกน QR จากหน้าจอโทรศัพท์ (เครื่องสแกนส่ง Enter)</div>
                    </div>
                    <div style={{ ...styles.badge, ...(status === "success" ? styles.badgeOk : status === "fail" ? styles.badgeFail : styles.badgeIdle) }}>
                        {statusBadge}
                    </div>
                </div>

                <div style={styles.amountRow}>
                    <div style={styles.amountLabel}>ยอดชำระ</div>
                    <div style={styles.amountBox}>
                        <button style={styles.smallBtn} onClick={() => setAmount((a) => Math.max(1, a - 1))}>-</button>
                        <div style={styles.amountValue}>{amount} บาท</div>
                        <button style={styles.smallBtn} onClick={() => setAmount((a) => a + 1)}>+</button>
                    </div>
                </div>

                <div style={styles.messageBox}>
                    <div style={styles.message}>{message}</div>
                    <div style={styles.hint}>ให้แน่ใจว่าหน้านี้ถูกโฟกัสอยู่ แล้วสแกน QR ได้เลย</div>
                </div>

                {/* input ซ่อน: เครื่องสแกนจะ "พิมพ์" เข้ามา */}
                <input
                    ref={inputRef}
                    value={raw}
                    onChange={(e) => setRaw(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            const payload = raw.trim();
                            setRaw("");
                            if (payload) submitScan(payload);
                        }
                    }}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    style={styles.hiddenInput}
                />
            </div>
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    page: {
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "linear-gradient(135deg, #0f172a 0%, #111827 50%, #0b1220 100%)",
        padding: 24,
        color: "white",
        fontFamily: "system-ui, -apple-system, Segoe UI, Roboto",
    },
    card: {
        width: "min(720px, 100%)",
        borderRadius: 20,
        padding: 22,
        background: "rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: "0 18px 60px rgba(0,0,0,0.45)",
        backdropFilter: "blur(10px)",
    },
    headerRow: { display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between" },
    title: { fontSize: 22, fontWeight: 800, letterSpacing: 0.2 },
    subtitle: { fontSize: 13, opacity: 0.8, marginTop: 4 },
    badge: { padding: "8px 12px", borderRadius: 999, fontSize: 12, fontWeight: 700, border: "1px solid rgba(255,255,255,0.18)" },
    badgeIdle: { background: "rgba(255,255,255,0.08)" },
    badgeOk: { background: "rgba(34,197,94,0.22)" },
    badgeFail: { background: "rgba(239,68,68,0.22)" },

    amountRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16, gap: 12 },
    amountLabel: { fontSize: 14, opacity: 0.85 },
    amountBox: { display: "flex", alignItems: "center", gap: 10, padding: 10, borderRadius: 14, background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" },
    amountValue: { minWidth: 90, textAlign: "center", fontWeight: 800 },
    smallBtn: { width: 36, height: 36, borderRadius: 12, border: "1px solid rgba(255,255,255,0.18)", background: "rgba(255,255,255,0.08)", color: "white", cursor: "pointer" },

    messageBox: { marginTop: 14, padding: 16, borderRadius: 16, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)" },
    message: { fontSize: 16, fontWeight: 700 },
    hint: { fontSize: 12, opacity: 0.8, marginTop: 6 },

    hiddenInput: { position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 },
};
