// src/components/ForgotPassword.jsx
import React, { useState } from "react";

export default function ForgotPassword({ onClose }) {
  const [step, setStep] = useState("request"); // request, verify, reset, done
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  const apiBase = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";

  function showMessage(text, isError = false) {
    setMessage({ text, isError });
    // keep message visible a little but not required
  }

  async function requestOtp(e) {
    e && e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`${apiBase}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to request OTP");
      showMessage("OTP sent — check your email (inbox/spam).");
      setStep("verify");
    } catch (err) {
      showMessage(err.message || "Error sending OTP", true);
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e) {
    e && e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`${apiBase}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Invalid OTP");
      showMessage("OTP verified — you can now reset your password.");
      setStep("reset");
    } catch (err) {
      showMessage(err.message || "Error verifying OTP", true);
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword(e) {
    e && e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`${apiBase}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Reset failed");
      showMessage("Password reset successful. You can sign in now.");
      setStep("done");
      setTimeout(() => {
        onClose && onClose();
      }, 1200);
    } catch (err) {
      showMessage(err.message || "Error resetting password", true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="forgot-password-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h5 style={{ margin: 0 }}>Forgot Password</h5>
        <button className="btn btn-sm btn-light" onClick={() => onClose && onClose()}>
          Close
        </button>
      </div>

      {message && (
        <div className={`alert ${message.isError ? "alert-danger" : "alert-info"} mt-3`}>
          {message.text}
        </div>
      )}

      {step === "request" && (
        <form onSubmit={requestOtp} className="mt-3">
          <div className="mb-3">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
          </div>
          <button className="btn btn-primary" disabled={loading}>
            {loading ? "Sending..." : "Send OTP"}
          </button>
        </form>
      )}

      {step === "verify" && (
        <form onSubmit={verifyOtp} className="mt-3">
          <div className="mb-3">
            <label className="form-label">OTP (check your email)</label>
            <input
              className="form-control"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
              placeholder="123456"
            />
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-primary" disabled={loading}>
              {loading ? "Verifying..." : "Verify OTP"}
            </button>
            <button
              type="button"
              className="btn btn-link"
              onClick={() => {
                setStep("request");
                setMessage(null);
              }}
            >
              Resend
            </button>
          </div>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={resetPassword} className="mt-3">
          <div className="mb-3">
            <label className="form-label">New password</label>
            <input
              type="password"
              className="form-control"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>
          <div className="mb-3">
            <label className="form-label">Confirm OTP</label>
            <input
              className="form-control"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
            />
          </div>
          <button className="btn btn-success" disabled={loading}>
            {loading ? "Resetting..." : "Reset Password"}
          </button>
        </form>
      )}

      {step === "done" && (
        <div className="mt-3">
          <div className="alert alert-success">Password changed. You can login now.</div>
        </div>
      )}
    </div>
  );
}
