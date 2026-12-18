/** A section through a sample, kept schematic to distinguish it from a job photo. */
export default function FinishPrint({ concrete }: { concrete: boolean }) {
  return (
    <svg
      viewBox="0 0 156 134"
      width="156"
      height="134"
      aria-hidden
      className="finishPrint"
      fill="none"
      stroke="#151719"
      strokeWidth="3.2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="m3 94 60-26 89 28-55 36-80-19z" fill="#dacfae" stroke="none" />
      <path d="M8 71l88 21 51-32v30l-51 34-88-22z" fill={concrete ? "#c4c1af" : "#393f41"} />
      <path d="M96 92v32l51-34V60z" fill={concrete ? "#9f9f95" : "#20272a"} />
      <path d="M8 71l52-31 87 20-51 32z" fill={concrete ? "#f5f3e8" : "#85857b"} />
      {concrete ? (
        <>
          <path
            d="M25 68l35-21m-30 26 15-9m31-14-12 7M106 75l21-12m-37 18 10-6M14 78l43 11m22 16 9 2m25 1 14-9"
            stroke="#868578"
            strokeWidth="1.8"
          />
          <path d="M85 50l-51 31v26M50 77l49 12v31m-19-29v26" stroke="#817e73" strokeWidth="1.6" />
          <path d="M41 77l48-30m-1 44v30" stroke="#fffefa" strokeWidth="2.3" />
          <ellipse cx="92" cy="66" rx="20" ry="5" stroke="none" fill="#0002" />
          <path d="M85 9C81 26 66 37 66 48a19 19 0 0 0 38 0C104 36 90 23 85 9Z" fill="#679e9c" />
          <path d="M80 36q-7 9-5 15" fill="none" strokeWidth="5" stroke="white" />
          <path d="M53 28c-2 8-9 13-9 19a9 9 0 0 0 18 0c0-6-7-12-9-19z" fill="#95c9c8" />
          <path d="M122 12l-9 11m22 5-16 4m-11-26-4 9" strokeWidth="5" stroke="#d89f00" />
        </>
      ) : (
        <>
          <path d="M8 71 60 40l63 14-51 32z" stroke="none" fill="#1c2728" />
          <path
            d="m19 88 4-2 4 3-4 1zm30 7 3 3-6 2v-6zm25 17 3-5 6 2-3 4zm-37-17 2-4 3 3-3 2zm20 6 3-7 7 6zm52 1 6-4 2 2-8 6zm23-12 3-7 3 5zM32 101l-4-2 2-2 4 1z"
            fill="#8a918d"
            stroke="none"
          />
          <path
            d="m85 78 4-3m7 7 5-3m14-13 6-2M32 66l12-7m-2 9 17-10"
            fill="none"
            stroke="#e0d9bc"
            strokeWidth="1.5"
          />
          <g>
            <path d="m61 73 59-36 6 5v11L67 89l-6-4z" fill="#202829" />
            <path d="m61 71 58-34 9 4-60 37-7-5z" fill="#fff7dc" />
            <path d="m68 78 60-37v7L68 85z" fill="#ffcb21" />
            <path d="M89 57q-1-11 1-17l20-35 8 5-20 34-3 12z" fill="#ffcb21" />
            <path d="m86 58 4-16 10 5-3 12-9 4Z" fill="#fff7dc" />
            <path d="m78 31-5-11m-5 18-12-6m7 16-12 1" strokeWidth="4.5" stroke="#e1a000" />
          </g>
        </>
      )}
    </svg>
  );
}
