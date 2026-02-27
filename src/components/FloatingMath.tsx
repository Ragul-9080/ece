import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const MATH_SYMBOLS = [
  "∑", "∫", "∂", "∇", "∞", "π", "θ", "λ", "Δ", "Ω",
  "√", "∮", "⊕", "⊗", "≈", "≠", "≤", "≥", "∈", "∉",
  "∀", "∃", "⟨", "⟩", "ℝ", "ℂ", "ℤ", "⊂", "⊃", "∪",
  "∩", "⊥", "∥", "∝", "⇒", "⇔", "↦", "∘", "⊞", "⊠",
  "E=mc²", "f(x)", "dy/dx", "∮B·dl", "SHA-256", "AES",
  "2⁶⁴", "mod p", "gcd", "RSA", "x⊕y", "H(m)",
  "α", "β", "γ", "δ", "ε", "ζ", "η", "ι", "κ", "μ",
  "ν", "ξ", "ρ", "σ", "τ", "φ", "χ", "ψ", "ω",
  "℘", "ℵ", "ℏ", "⊢", "⊨", "⊤", "⊥", "⋀", "⋁", "⋂",
  "⋃", "⟶", "⟹", "⟺", "↔", "↑", "↓", "⇑", "⇓",
  "∏", "∐", "⊎", "⊘", "⊙", "⊛", "⊜", "⊝",
  "≡", "≅", "≃", "≇", "≉", "≪", "≫", "≶", "≷",
  "⌈", "⌉", "⌊", "⌋", "⟦", "⟧",
  "∧", "∨", "¬", "⊻", "⊼", "⊽",
  "0x4F", "0xFF", "<<", ">>", "&&", "||",
  "P≠NP", "O(n)", "log₂", "n!", "xⁿ", "eⁱπ",
  "∂f/∂x", "lim", "det", "ker", "dim", "sup", "inf",
  "HMAC", "CBC", "GCM", "XOR", "ECDSA", "P-256",
  "†", "‡", "§", "¶", "⁂", "※", "⌘", "⏣", "⎔",
  "⬡", "⬢", "◈", "◉", "◊", "▣", "▤", "▥", "▦",
];

interface FloatingElement {
  id: number;
  symbol: string;
  x: number;
  y: number;
  size: number;
  duration: number;
  delay: number;
  color: "primary" | "accent";
}

const FloatingMath = () => {
  const [elements, setElements] = useState<FloatingElement[]>([]);

  useEffect(() => {
    const generated: FloatingElement[] = Array.from({ length: 40 }, (_, i) => ({
      id: i,
      symbol: MATH_SYMBOLS[Math.floor(Math.random() * MATH_SYMBOLS.length)],
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 12 + Math.random() * 16,
      duration: 12 + Math.random() * 20,
      delay: Math.random() * -20,
      color: Math.random() > 0.5 ? "primary" : "accent",
    }));
    setElements(generated);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[1] overflow-hidden">
      <AnimatePresence>
        {elements.map((el) => (
          <motion.span
            key={el.id}
            className={`absolute font-mono select-none ${
              el.color === "primary" ? "text-primary" : "text-accent"
            }`}
            style={{
              left: `${el.x}%`,
              top: `${el.y}%`,
              fontSize: `${el.size}px`,
            }}
            initial={{ opacity: 0, y: 20, rotate: -15 }}
            animate={{
              opacity: [0, 0.15, 0.25, 0.15, 0],
              y: [20, -60, -140, -220, -300],
              x: [0, Math.random() * 40 - 20, Math.random() * 60 - 30],
              rotate: [-15, 10, -5, 15, 0],
              scale: [0.8, 1, 1.1, 1, 0.8],
            }}
            transition={{
              duration: el.duration,
              delay: el.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            {el.symbol}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default FloatingMath;
