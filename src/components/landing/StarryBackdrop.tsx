"use client";

export function StarryBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Concentric glowing violet orbit rings */}
      <div
        className="absolute left-1/2 -top-48 h-[920px] w-[920px] -translate-x-1/2 rounded-full border border-[var(--accent-soft)]/15"
        style={{
          boxShadow:
            "0 0 60px rgba(67,98,195,0.14), inset 0 0 40px rgba(158,170,255,0.05)",
        }}
      />
      <div
        className="absolute left-1/2 -top-20 h-[660px] w-[660px] -translate-x-1/2 rounded-full border border-[var(--accent-soft)]/15"
        style={{
          boxShadow: "0 0 50px rgba(139,92,246,0.1)",
        }}
      />
      <div className="absolute left-1/2 top-16 h-[420px] w-[420px] -translate-x-1/2 rounded-full border border-dashed border-[var(--accent-soft)]/15" />

      {/* Ambient radial violet & indigo cosmic glows */}
      <div
        className="absolute -top-40 left-1/4 h-[520px] w-[520px] rounded-full opacity-30 blur-[120px]"
        style={{
          background:
            "radial-gradient(circle, rgba(158,170,255,0.45) 0%, rgba(67,98,195,0) 70%)",
        }}
      />
      <div
        className="absolute top-1/3 -right-24 h-[460px] w-[460px] rounded-full opacity-25 blur-[120px]"
        style={{
          background:
            "radial-gradient(circle, rgba(139,92,246,0.45) 0%, rgba(25,24,63,0) 70%)",
        }}
      />

      {/* Twinkling star field */}
      <svg
        className="h-full w-full opacity-65"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <circle cx="110" cy="95" r="1.4" fill="rgba(255,255,255,0.65)" />
        <circle cx="240" cy="180" r="1.1" fill="rgba(158,170,255,0.7)" />
        <circle cx="380" cy="70" r="1.6" fill="rgba(255,255,255,0.55)" />
        <circle cx="520" cy="210" r="1.1" fill="rgba(255,255,255,0.45)" />
        <circle cx="670" cy="115" r="1.5" fill="rgba(196,181,253,0.7)" />
        <circle cx="840" cy="65" r="1.2" fill="rgba(255,255,255,0.55)" />
        <circle cx="1040" cy="130" r="1.6" fill="rgba(255,255,255,0.7)" />
        <circle cx="1220" cy="85" r="1.3" fill="rgba(158,170,255,0.65)" />
        <circle cx="1340" cy="220" r="1.5" fill="rgba(255,255,255,0.5)" />
        <circle cx="160" cy="540" r="1.3" fill="rgba(255,255,255,0.45)" />
        <circle cx="1290" cy="610" r="1.4" fill="rgba(196,181,253,0.55)" />
      </svg>
    </div>
  );
}
