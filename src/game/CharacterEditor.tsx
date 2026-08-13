// Shared editor UI for CharacterStyle. Used by /customize page and in-game CustomizePanel.
import { useState } from "react";
import {
  type CharacterStyle,
  EYE_STYLES,
  MOUTH_STYLES,
  HAIR_STYLES,
  BEARD_STYLES,
  SKIN_PALETTE,
  HAIR_PALETTE,
  EYE_PALETTE,
  SHIRT_PALETTE,
  PANTS_PALETTE,
  SHOES_PALETTE,
  HAT_PALETTE,
} from "./character";

type Tab = "face" | "hair" | "beard" | "body";

export function CharacterEditor({
  style,
  onChange,
}: {
  style: CharacterStyle;
  onChange: (patch: Partial<CharacterStyle>) => void;
}) {
  const [tab, setTab] = useState<Tab>("face");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(["face", "hair", "beard", "body"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={
              "rounded border-2 px-3 py-1.5 text-xs uppercase tracking-wider " +
              (tab === t
                ? "border-emerald-400 bg-emerald-500/20"
                : "border-white/10 bg-zinc-800 hover:bg-zinc-700")
            }
          >
            {t === "face" ? "Rosto" : t === "hair" ? "Cabelo" : t === "beard" ? "Barba" : "Corpo"}
          </button>
        ))}
      </div>

      {tab === "face" && (
        <div className="space-y-4">
          <Section title="Pele">
            <Swatches
              values={SKIN_PALETTE}
              active={style.skin}
              onPick={(v) => onChange({ skin: v! })}
            />
          </Section>
          <Section title="Cor dos olhos">
            <Swatches
              values={EYE_PALETTE}
              active={style.eyeColor}
              onPick={(v) => onChange({ eyeColor: v! })}
            />
          </Section>
          <Section title="Estilo dos olhos">
            <Pills values={EYE_STYLES} active={style.eyes} onPick={(v) => onChange({ eyes: v })} />
          </Section>
          <Section title="Boca">
            <Pills
              values={MOUTH_STYLES}
              active={style.mouth}
              onPick={(v) => onChange({ mouth: v })}
            />
          </Section>
        </div>
      )}

      {tab === "hair" && (
        <div className="space-y-4">
          <Section title="Estilo do cabelo">
            <Pills values={HAIR_STYLES} active={style.hair} onPick={(v) => onChange({ hair: v })} />
          </Section>
          <Section title="Cor do cabelo">
            <Swatches
              values={HAIR_PALETTE}
              active={style.hairColor}
              onPick={(v) => onChange({ hairColor: v! })}
            />
          </Section>
        </div>
      )}

      {tab === "beard" && (
        <div className="space-y-4">
          <Section title="Estilo da barba">
            <Pills
              values={BEARD_STYLES}
              active={style.beard}
              onPick={(v) => onChange({ beard: v })}
            />
          </Section>
          <Section title="Cor da barba">
            <Swatches
              values={HAIR_PALETTE}
              active={style.beardColor}
              onPick={(v) => onChange({ beardColor: v! })}
            />
          </Section>
        </div>
      )}

      {tab === "body" && (
        <div className="space-y-4">
          <Section title="Camisa">
            <Swatches
              values={SHIRT_PALETTE}
              active={style.shirt}
              onPick={(v) => onChange({ shirt: v! })}
            />
          </Section>
          <Section title="Calça">
            <Swatches
              values={PANTS_PALETTE}
              active={style.pants}
              onPick={(v) => onChange({ pants: v! })}
            />
          </Section>
          <Section title="Sapatos">
            <Swatches
              values={SHOES_PALETTE}
              active={style.shoes}
              onPick={(v) => onChange({ shoes: v! })}
            />
          </Section>
          <Section title="Chapéu">
            <Swatches
              values={HAT_PALETTE}
              active={style.hat}
              onPick={(v) => onChange({ hat: v })}
            />
          </Section>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 text-[11px] uppercase tracking-widest text-white/60">{title}</div>
      {children}
    </div>
  );
}

function Swatches({
  values,
  active,
  onPick,
}: {
  values: (string | null)[];
  active: string | null;
  onPick: (v: string | null) => void;
}) {
  return (
    <div className="grid grid-cols-10 gap-1.5">
      {values.map((c, i) => (
        <button
          key={i}
          onClick={() => onPick(c)}
          className={
            "aspect-square rounded border-2 transition-transform hover:scale-110 " +
            (active === c ? "border-amber-300 ring-2 ring-amber-300/40" : "border-white/15")
          }
          style={{
            background: c || "transparent",
            backgroundImage: c
              ? undefined
              : "repeating-linear-gradient(45deg,#444 0 6px,#222 6px 12px)",
          }}
          title={c ?? "nenhum"}
        />
      ))}
    </div>
  );
}

function Pills<T extends string>({
  values,
  active,
  onPick,
}: {
  values: T[];
  active: T;
  onPick: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {values.map((v) => (
        <button
          key={v}
          onClick={() => onPick(v)}
          className={
            "rounded border px-2.5 py-1 text-[11px] uppercase tracking-wider " +
            (active === v
              ? "border-emerald-400 bg-emerald-500/25 text-emerald-100"
              : "border-white/10 bg-zinc-800 hover:bg-zinc-700 text-white/80")
          }
        >
          {v}
        </button>
      ))}
    </div>
  );
}
