// Sagome a due inchiostri per le quattro testate di quartiere.
export function Skyline({ district }) {
  return (
    <svg className="mb-sky" aria-hidden viewBox="0 0 196 70" fill="var(--paper)">
      <circle cx="115" cy="39" r="32" fill="var(--yellow)" />
      <path d="M75 5H139M65 11H143M74 17H157M68 23H150M71 29H159" stroke="var(--ink)" strokeWidth="2" />
      {district === 0 && <>
        <path d="M2 70V56H11V42H28V60H34V34H49V60H53V19H60V65H69V48H76V40H84V64H149V30H158V66H178V49H193V70Z" fill="var(--district)" />
        <path d="M14 70V52H23V43H35V54H49L69 41V54L89 41V54L109 41V55H123L126 11H135L138 55H142L144 21H152L154 55H160V44H183V70Z" stroke="var(--ink)" strokeWidth="2"/>
        <path d="M122 16H137M122 23H137M141 26H156M141 33H156" stroke="var(--red)" strokeWidth="4"/>
        <path d="M52 61H117M164 51H181M164 60H181" stroke="var(--ink)" strokeWidth="4" strokeDasharray="4 3"/>
      </>}
      {district === 1 && <>
        <path d="M5 70V57H17V36H37V55H45V27H57V62H75V51H140V34H173V58H188V70Z" fill="var(--district)"/>
        <path d="M20 70V52H48V44H62V38H71V24H132V38H143V44H154V52H177V70Z" stroke="var(--ink)" strokeWidth="2"/>
        <path d="M77 31H126M89 39H114M20 60H180" stroke="var(--ink)" strokeWidth="4" strokeDasharray="6 3"/>
        <path d="M80 53H122" stroke="var(--district)" strokeWidth="10" strokeDasharray="11 4"/>
      </>}
      {district === 2 && <>
        <path d="M0 66L65 43 90 18 115 24 126 21 148 39 196 64Z" fill="var(--district)"/>
        <path d="M10 70V52H24V31H36V42H50V58H62V51H79V61H137V52H149V36H166V44H183V70Z"/>
        <path d="M21 57H53M148 58H177M151 44H165M77 66H132" stroke="var(--ink)" strokeWidth="4" strokeDasharray="5 3"/>
        <path d="M88 58H117L110 62H97ZM93 55L108 38V55Z"/>
      </>}
      {district === 3 && <>
        <path d="M2 70V52H42V41H66V52H127V40H150V53H186V70Z" fill="var(--district)"/>
        {[0, 1, 2].map(n => <g key={n} transform={`translate(99 ${n * 17 + 6}) scale(${1 + n * .28} 1)`}>
          <path d="M-39 9Q-19 17 0 0Q19 17 39 9L34 16H-34Z" stroke="var(--ink)" strokeWidth="2"/>
          <path d="M-26 17H26V25H-26Z" fill="var(--red)"/>
        </g>)}
      </>}
    </svg>
  );
}
