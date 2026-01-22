import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

/** กันสแกนซ้ำแบบง่าย ๆ (ของจริงใช้ DB + TTL) */
const usedPayload = new Set<string>();

function mockProvider(payload: string, amount: number) {
  // จำลอง validate
  if (!payload || payload.length < 8) return { ok: false, code: "INVALID_QR" };
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, code: "INVALID_AMOUNT" };

  // จำลอง random fail 10%
  if (Math.random() < 0.1) return { ok: false, code: "DECLINED" };

  return { ok: true, paymentRef: "PAY_" + Math.random().toString(16).slice(2) };
}

app.post("/api/scan/consumer-qr", (req, res) => {
  const { orderId, amount, payload } = req.body ?? {};

  if (typeof orderId !== "string" || !orderId.trim()) {
    return res.status(400).json({ message: "orderId is required" });
  }
  if (typeof amount !== "number") {
    return res.status(400).json({ message: "amount must be number" });
  }
  if (typeof payload !== "string" || !payload.trim()) {
    return res.status(400).json({ message: "payload is required" });
  }

  const clean = payload.trim();

  if (usedPayload.has(clean)) {
    return res.status(409).json({ message: "QR already used" });
  }

  const r = mockProvider(clean, amount);
  if (!r.ok) {
    return res.status(402).json({ message: `Payment failed: ${r.code}` });
  }

  usedPayload.add(clean);

  return res.json({
    orderId,
    amount,
    status: "SUCCESS",
    paymentRef: r.paymentRef,
  });
});

app.get("/health", (_, res) => res.json({ ok: true }));

app.listen(4000, () => console.log("API on http://localhost:4000"));
