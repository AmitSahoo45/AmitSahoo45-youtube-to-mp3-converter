/** The papers people can choose. Their full colours are in app/globals.css. */
export const PAPERS = [
  { id: 'swiss', name: 'Swiss Paper', colors: ['#f5f3ee', '#d63b2f'] },
  { id: 'velvet', name: 'Oxblood Velvet', colors: ['#160d11', '#d9687a'] },
  { id: 'limestone', name: 'Warm Limestone', colors: ['#f3ede2', '#b84a27'] },
  { id: 'concrete', name: 'Raw Concrete', colors: ['#eaeae6', '#ba5624'] },
] as const

export type PaperId = (typeof PAPERS)[number]['id']

/** Sent on window after the paper changes, so the artwork prints itself again. */
export const PAPER_CHANGED = 'paperchange'

/** Runs in the head, before anything is drawn, so the page never flashes the wrong colour. */
export const PAPER_SCRIPT = `(function(){var p;try{p=localStorage.getItem('paper')}catch(e){}if(${JSON.stringify(
  PAPERS.map(({ id }) => id)
)}.indexOf(p)<0)p=matchMedia('(prefers-color-scheme: dark)').matches?'velvet':'swiss';document.documentElement.dataset.paper=p})()`
