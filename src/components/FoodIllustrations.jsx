// SVG food illustrations used across the page.
// Designed in a soft, painted editorial style to match the reference aesthetic.

export function PastaBowl({ className = "" }) {
  return (
    <svg
      viewBox="0 0 500 500"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id="bowlShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1c3027" stopOpacity="0.35" />
          <stop offset="80%" stopColor="#1c3027" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bowlInner" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FBF6EA" />
          <stop offset="100%" stopColor="#E8DFC4" />
        </linearGradient>
        <linearGradient id="sauceGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E76A3C" />
          <stop offset="100%" stopColor="#C44617" />
        </linearGradient>
        <linearGradient id="pastaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F4D472" />
          <stop offset="100%" stopColor="#E1A040" />
        </linearGradient>
      </defs>

      {/* Soft drop shadow */}
      <ellipse
        cx="250"
        cy="430"
        rx="200"
        ry="22"
        fill="url(#bowlShadow)"
      />

      {/* Bowl rim */}
      <ellipse cx="250" cy="240" rx="210" ry="55" fill="#F2E8CC" />
      <ellipse cx="250" cy="235" rx="210" ry="55" fill="#FBF6EA" />
      {/* Bowl body */}
      <path
        d="M 40 235 Q 60 410 250 425 Q 440 410 460 235 Z"
        fill="#FBF6EA"
      />
      {/* Inner shadow */}
      <ellipse cx="250" cy="235" rx="195" ry="48" fill="url(#bowlInner)" />
      <ellipse cx="250" cy="235" rx="195" ry="48" fill="#EFE5C7" />

      {/* Sauce base */}
      <ellipse cx="250" cy="232" rx="186" ry="44" fill="url(#sauceGrad)" />

      {/* Pasta tubes scattered */}
      {Array.from({ length: 28 }).map((_, i) => {
        const angle = (i * 137.5) % 360;
        const rad = (angle * Math.PI) / 180;
        const r = 40 + (i % 5) * 22;
        const x = 250 + Math.cos(rad) * r;
        const y = 230 + Math.sin(rad) * (r * 0.23);
        const rot = (i * 53) % 360;
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
            <rect
              x="-14"
              y="-6"
              width="28"
              height="12"
              rx="4"
              fill="url(#pastaGrad)"
              stroke="#A66A1F"
              strokeWidth="0.6"
            />
            <rect
              x="-14"
              y="-6"
              width="28"
              height="4"
              rx="2"
              fill="#F8E29C"
              opacity="0.7"
            />
          </g>
        );
      })}

      {/* Cherry tomatoes */}
      <circle cx="190" cy="210" r="14" fill="#D9531E" />
      <circle cx="186" cy="206" r="4" fill="#F8C394" opacity="0.7" />
      <circle cx="318" cy="218" r="13" fill="#E76A3C" />
      <circle cx="314" cy="214" r="3.5" fill="#FBD9B8" opacity="0.7" />
      <circle cx="270" cy="240" r="11" fill="#C44617" />

      {/* Basil leaves */}
      <g transform="translate(220 195) rotate(-20)">
        <path
          d="M 0 0 Q 10 -18 22 -6 Q 12 8 0 0 Z"
          fill="#3A5C4C"
          stroke="#243C32"
          strokeWidth="0.8"
        />
        <path d="M 4 -4 L 18 -10" stroke="#243C32" strokeWidth="0.6" />
      </g>
      <g transform="translate(285 200) rotate(35)">
        <path d="M 0 0 Q 10 -18 22 -6 Q 12 8 0 0 Z" fill="#3A5C4C" />
      </g>
      <g transform="translate(250 218) rotate(8)">
        <path d="M 0 0 Q 12 -20 26 -6 Q 14 10 0 0 Z" fill="#2D4A3D" />
      </g>

      {/* Parmesan flakes */}
      {Array.from({ length: 18 }).map((_, i) => {
        const x = 110 + Math.random() * 280;
        const y = 200 + Math.random() * 60;
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width="3"
            height="3"
            fill="#FBF6EA"
            opacity="0.85"
            transform={`rotate(${i * 20} ${x} ${y})`}
          />
        );
      })}

      {/* Bowl highlight */}
      <ellipse
        cx="170"
        cy="200"
        rx="42"
        ry="6"
        fill="#FBF6EA"
        opacity="0.5"
      />
    </svg>
  );
}

// Larger, photo-realistic-feeling bowl illustrations matching the hero's quality
export function CurrySoup({ className = "" }) {
  return (
    <svg viewBox="0 0 400 400" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="currySauce" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#F4D472" />
          <stop offset="60%" stopColor="#E1A040" />
          <stop offset="100%" stopColor="#B4761A" />
        </radialGradient>
        <linearGradient id="curryBowl" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FBF6EA" />
          <stop offset="100%" stopColor="#D9C49A" />
        </linearGradient>
        <radialGradient id="curryShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1c3027" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#1c3027" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="340" rx="160" ry="18" fill="url(#curryShadow)" />
      {/* bowl outer */}
      <ellipse cx="200" cy="190" rx="170" ry="44" fill="#F2E8CC" />
      <ellipse cx="200" cy="186" rx="170" ry="44" fill="url(#curryBowl)" />
      <path d="M 30 190 Q 50 330 200 340 Q 350 330 370 190 Z" fill="url(#curryBowl)" />
      {/* sauce */}
      <ellipse cx="200" cy="186" rx="156" ry="36" fill="#E8D9B0" />
      <ellipse cx="200" cy="184" rx="150" ry="33" fill="url(#currySauce)" />
      {/* lentils / chickpeas */}
      {Array.from({ length: 22 }).map((_, i) => {
        const a = (i * 71) % 360;
        const r = 30 + (i % 6) * 16;
        const x = 200 + Math.cos((a * Math.PI) / 180) * r;
        const y = 184 + Math.sin((a * Math.PI) / 180) * (r * 0.28);
        return (
          <g key={i}>
            <ellipse cx={x} cy={y} rx="8" ry="6" fill="#E1A040" />
            <ellipse cx={x - 2} cy={y - 2} rx="3" ry="1.6" fill="#F4D472" opacity="0.8" />
          </g>
        );
      })}
      {/* coriander leaves */}
      <path d="M 170 170 Q 184 152 198 168 Q 188 184 170 170 Z" fill="#2D4A3D" />
      <path d="M 200 175 Q 214 158 230 174 Q 218 188 200 175 Z" fill="#3A5C4C" />
      <path d="M 230 188 Q 246 172 256 188 Q 246 200 230 188 Z" fill="#2D4A3D" />
      {/* chili float */}
      <path d="M 152 195 Q 162 188 180 196" stroke="#C44617" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* highlight */}
      <ellipse cx="150" cy="166" rx="40" ry="6" fill="#FBF6EA" opacity="0.5" />
    </svg>
  );
}

export function SaffronRice({ className = "" }) {
  return (
    <svg viewBox="0 0 400 400" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="riceBowl" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FBF6EA" />
          <stop offset="100%" stopColor="#D6BE82" />
        </linearGradient>
        <radialGradient id="riceShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1c3027" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#1c3027" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="340" rx="160" ry="18" fill="url(#riceShadow)" />
      <ellipse cx="200" cy="190" rx="170" ry="44" fill="#F2E8CC" />
      <path d="M 30 190 Q 50 330 200 340 Q 350 330 370 190 Z" fill="url(#riceBowl)" />
      {/* rice base */}
      <ellipse cx="200" cy="184" rx="150" ry="34" fill="#EFC34A" />
      <ellipse cx="200" cy="180" rx="138" ry="28" fill="#F4D472" />
      {/* saffron-colored rice mound */}
      <ellipse cx="200" cy="174" rx="120" ry="24" fill="#E1A040" opacity="0.7" />
      {/* rice grains */}
      {Array.from({ length: 90 }).map((_, i) => {
        const a = (i * 47) % 360;
        const r = 4 + (i % 9) * 14;
        const x = 200 + Math.cos((a * Math.PI) / 180) * r;
        const y = 178 + Math.sin((a * Math.PI) / 180) * (r * 0.25);
        return (
          <ellipse
            key={i}
            cx={x}
            cy={y}
            rx="4.5"
            ry="2"
            fill={i % 6 === 0 ? "#E76A3C" : "#FBF6EA"}
            transform={`rotate(${a} ${x} ${y})`}
            opacity={i % 4 === 0 ? 0.85 : 1}
          />
        );
      })}
      {/* saffron strands */}
      <path d="M 160 168 Q 170 158 184 170" stroke="#A93A11" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M 220 178 Q 232 168 244 180" stroke="#C44617" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M 180 192 Q 192 184 204 194" stroke="#A93A11" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      {/* mint leaf */}
      <path d="M 244 168 Q 258 152 274 168 Q 262 184 244 168 Z" fill="#3A5C4C" />
      {/* chili */}
      <path d="M 134 188 Q 146 180 158 188" stroke="#D9531E" strokeWidth="3" strokeLinecap="round" fill="none" />
      <ellipse cx="148" cy="186" rx="6" ry="3" fill="#C44617" />
      {/* cashew */}
      <path d="M 250 192 Q 254 186 262 188 Q 264 196 256 198 Q 250 196 250 192 Z" fill="#FBF6EA" />
      <ellipse cx="150" cy="160" rx="36" ry="5" fill="#FBF6EA" opacity="0.5" />
    </svg>
  );
}

export function BainganBharta({ className = "" }) {
  return (
    <svg viewBox="0 0 400 400" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bhartBowl" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FBF6EA" />
          <stop offset="100%" stopColor="#C8B485" />
        </linearGradient>
        <radialGradient id="bhartaSauce" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#A05428" />
          <stop offset="60%" stopColor="#7A4218" />
          <stop offset="100%" stopColor="#5C2C0E" />
        </radialGradient>
        <radialGradient id="bhartaShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="340" rx="160" ry="18" fill="url(#bhartaShadow)" />
      <ellipse cx="200" cy="190" rx="170" ry="44" fill="#F2E8CC" />
      <path d="M 30 190 Q 50 330 200 340 Q 350 330 370 190 Z" fill="url(#bhartBowl)" />
      {/* bharta */}
      <ellipse cx="200" cy="184" rx="150" ry="34" fill="#3D1F0A" />
      <ellipse cx="200" cy="182" rx="142" ry="30" fill="url(#bhartaSauce)" />
      {/* mash texture lumps */}
      {Array.from({ length: 28 }).map((_, i) => {
        const a = (i * 31) % 360;
        const r = 8 + (i % 7) * 13;
        const x = 200 + Math.cos((a * Math.PI) / 180) * r;
        const y = 182 + Math.sin((a * Math.PI) / 180) * (r * 0.27);
        return (
          <ellipse
            key={i}
            cx={x}
            cy={y}
            rx={3 + (i % 4)}
            ry={2 + (i % 3)}
            fill={i % 3 === 0 ? "#A05428" : "#6B3413"}
            opacity="0.85"
          />
        );
      })}
      {/* onion bits */}
      {Array.from({ length: 14 }).map((_, i) => {
        const a = (i * 51) % 360;
        const r = 10 + (i % 5) * 16;
        const x = 200 + Math.cos((a * Math.PI) / 180) * r;
        const y = 182 + Math.sin((a * Math.PI) / 180) * (r * 0.27);
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width="3"
            height="3"
            rx="1"
            fill="#FBF6EA"
            opacity="0.9"
            transform={`rotate(${a} ${x} ${y})`}
          />
        );
      })}
      {/* coriander */}
      <path d="M 180 170 Q 196 156 210 172 Q 196 186 180 170 Z" fill="#3A5C4C" />
      <path d="M 218 178 Q 232 166 246 180 Q 234 192 218 178 Z" fill="#2D4A3D" />
      {/* red chili */}
      <path d="M 158 198 Q 170 192 186 198" stroke="#D9531E" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* highlight */}
      <ellipse cx="150" cy="166" rx="36" ry="5" fill="#FBF6EA" opacity="0.4" />
    </svg>
  );
}

export function BasilLeaf({ className = "", flip = false }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={className}
      style={{ transform: flip ? "scaleX(-1)" : undefined }}
    >
      <path
        d="M 10 40 Q 20 8 50 12 Q 70 28 56 60 Q 30 70 10 40 Z"
        fill="#3A5C4C"
        stroke="#243C32"
        strokeWidth="1.2"
      />
      <path
        d="M 18 40 Q 30 20 50 18"
        stroke="#243C32"
        strokeWidth="1"
        fill="none"
      />
      <path d="M 28 36 L 38 28" stroke="#243C32" strokeWidth="0.8" />
      <path d="M 32 46 L 42 38" stroke="#243C32" strokeWidth="0.8" />
      <path d="M 38 52 L 48 44" stroke="#243C32" strokeWidth="0.8" />
    </svg>
  );
}

export function Tomato({ className = "" }) {
  return (
    <svg viewBox="0 0 80 80" className={className}>
      <circle cx="40" cy="44" r="28" fill="#D9531E" />
      <circle cx="32" cy="36" r="6" fill="#F8C394" opacity="0.7" />
      <path
        d="M 28 18 Q 40 10 52 18 Q 48 26 40 24 Q 32 26 28 18 Z"
        fill="#3A5C4C"
      />
      <path
        d="M 40 24 L 40 14"
        stroke="#243C32"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ChiliPepper({ className = "" }) {
  return (
    <svg viewBox="0 0 80 80" className={className}>
      <path
        d="M 14 24 Q 18 14 32 16 Q 56 18 66 50 Q 60 70 40 66 Q 22 60 14 24 Z"
        fill="#D9531E"
      />
      <path d="M 28 16 L 38 8" stroke="#3A5C4C" strokeWidth="3" strokeLinecap="round" />
      <path d="M 22 22 Q 30 30 28 50" stroke="#A93A11" strokeWidth="1.5" fill="none" />
    </svg>
  );
}

export function GarlicBulb({ className = "" }) {
  return (
    <svg viewBox="0 0 80 80" className={className}>
      <ellipse cx="40" cy="46" rx="22" ry="26" fill="#F7F0DE" stroke="#C4B89A" strokeWidth="1.2" />
      <path d="M 40 22 Q 36 18 38 12" stroke="#3A5C4C" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M 28 36 Q 24 50 32 64" stroke="#C4B89A" strokeWidth="0.8" fill="none" />
      <path d="M 52 36 Q 56 50 48 64" stroke="#C4B89A" strokeWidth="0.8" fill="none" />
      <path d="M 40 26 L 40 68" stroke="#C4B89A" strokeWidth="0.8" />
    </svg>
  );
}

export function Pizza({ className = "" }) {
  return (
    <svg
      viewBox="0 0 500 500"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id="pizzaShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0d1a14" stopOpacity="0.45" />
          <stop offset="80%" stopColor="#0d1a14" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pizzaCrust" cx="50%" cy="50%" r="50%">
          <stop offset="60%" stopColor="#D9AB78" />
          <stop offset="100%" stopColor="#8A5A2E" />
        </radialGradient>
        <radialGradient id="pizzaSauce" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E76A3C" />
          <stop offset="100%" stopColor="#A93A11" />
        </radialGradient>
        <radialGradient id="pizzaCheese" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FBF6EA" />
          <stop offset="100%" stopColor="#EFC34A" />
        </radialGradient>
      </defs>

      {/* Soft drop shadow */}
      <ellipse cx="250" cy="430" rx="210" ry="22" fill="url(#pizzaShadow)" />

      {/* Outer crust */}
      <circle cx="250" cy="250" r="215" fill="url(#pizzaCrust)" />
      <circle cx="250" cy="250" r="215" fill="#7A4A28" opacity="0.25" />

      {/* Crust bubbles / texture */}
      {Array.from({ length: 22 }).map((_, i) => {
        const a = (i * 16.4) % 360;
        const r = 198;
        const x = 250 + Math.cos((a * Math.PI) / 180) * r;
        const y = 250 + Math.sin((a * Math.PI) / 180) * r;
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={3 + (i % 3) * 1.2}
            fill="#F2D9AC"
            opacity={0.6 + (i % 3) * 0.15}
          />
        );
      })}

      {/* Inner crust ring (lighter) */}
      <circle cx="250" cy="250" r="195" fill="#E8C998" />

      {/* Sauce base */}
      <circle cx="250" cy="250" r="180" fill="url(#pizzaSauce)" />
      <circle cx="250" cy="250" r="178" fill="#C44617" opacity="0.45" />

      {/* Cheese blobs (organic, not perfect) */}
      <g fill="url(#pizzaCheese)" opacity="0.95">
        <ellipse cx="200" cy="180" rx="50" ry="38" />
        <ellipse cx="305" cy="190" rx="56" ry="34" />
        <ellipse cx="160" cy="260" rx="44" ry="32" />
        <ellipse cx="335" cy="285" rx="50" ry="38" />
        <ellipse cx="230" cy="310" rx="60" ry="42" />
        <ellipse cx="280" cy="135" rx="38" ry="22" />
        <ellipse cx="100" cy="240" rx="28" ry="20" />
        <ellipse cx="200" cy="370" rx="44" ry="22" />
        <ellipse cx="345" cy="365" rx="36" ry="22" />
      </g>
      {/* Cheese melted patches highlight */}
      <g fill="#FBF6EA" opacity="0.7">
        <ellipse cx="195" cy="170" rx="22" ry="12" />
        <ellipse cx="300" cy="180" rx="26" ry="12" />
        <ellipse cx="225" cy="300" rx="28" ry="14" />
      </g>

      {/* Pepperoni / tomato slices */}
      {[
        [165, 200, 28],
        [285, 165, 26],
        [340, 240, 30],
        [120, 290, 25],
        [220, 350, 28],
        [305, 345, 26],
        [375, 300, 22],
        [180, 130, 22],
      ].map(([cx, cy, r], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r={r} fill="#C44617" />
          <circle cx={cx} cy={cy} r={r} fill="#E76A3C" opacity="0.45" />
          <circle
            cx={cx - r * 0.25}
            cy={cy - r * 0.3}
            r={r * 0.25}
            fill="#FBD9B8"
            opacity="0.55"
          />
          {/* tiny dots on pepperoni */}
          <circle cx={cx + 3} cy={cy + 2} r="2" fill="#7A2009" opacity="0.7" />
          <circle cx={cx - 5} cy={cy + 7} r="1.5" fill="#7A2009" opacity="0.7" />
        </g>
      ))}

      {/* Basil leaves */}
      <g>
        <g transform="translate(255 215) rotate(-18)">
          <path
            d="M 0 0 Q 14 -24 32 -8 Q 18 12 0 0 Z"
            fill="#2D4A3D"
            stroke="#15241D"
            strokeWidth="0.8"
          />
        </g>
        <g transform="translate(150 230) rotate(45)">
          <path d="M 0 0 Q 12 -20 28 -6 Q 16 10 0 0 Z" fill="#3A5C4C" />
        </g>
        <g transform="translate(310 310) rotate(20)">
          <path d="M 0 0 Q 14 -22 32 -8 Q 18 12 0 0 Z" fill="#2D4A3D" />
        </g>
        <g transform="translate(230 130) rotate(-32)">
          <path d="M 0 0 Q 11 -18 26 -6 Q 14 10 0 0 Z" fill="#3A5C4C" />
        </g>
      </g>

      {/* Oregano flakes */}
      {Array.from({ length: 22 }).map((_, i) => {
        const a = (i * 31) % 360;
        const r = 30 + (i % 6) * 22;
        const x = 250 + Math.cos((a * Math.PI) / 180) * r;
        const y = 250 + Math.sin((a * Math.PI) / 180) * r;
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width="2.5"
            height="2.5"
            fill="#1A2D24"
            opacity="0.7"
            transform={`rotate(${a} ${x} ${y})`}
          />
        );
      })}

      {/* subtle top highlight */}
      <ellipse
        cx="200"
        cy="160"
        rx="80"
        ry="14"
        fill="#FBF6EA"
        opacity="0.25"
      />
    </svg>
  );
}

export function MushroomDot({ className = "" }) {
  return (
    <svg viewBox="0 0 60 60" className={className}>
      <ellipse cx="30" cy="30" rx="22" ry="14" fill="#A93A11" />
      <ellipse cx="30" cy="30" rx="22" ry="14" fill="#D9531E" opacity="0.6" />
      <rect x="22" y="34" width="16" height="16" rx="4" fill="#FBF6EA" />
    </svg>
  );
}
