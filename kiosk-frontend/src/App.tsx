import { Routes, Route, Navigate } from "react-router-dom";
import KioskScanPage from "./pages/KioskScanPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/kiosk/scan" replace />} />
      <Route path="/kiosk/scan" element={<KioskScanPage />} />

      {/* fallback */}
      <Route path="*" element={<Navigate to="/kiosk/scan" replace />} />
    </Routes>
  );
}
