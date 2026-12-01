import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import dose from './clinical/dose.json' with { type: 'json' }
import education from './clinical/education.json' with { type: 'json' }
import risk from './clinical/risk.json' with { type: 'json' }
import texts from './clinical/texts.json' with { type: 'json' }
import { contentReview } from './src/plan'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'reviewed-content-only',
      apply: 'build',
      buildStart() {
        const { unreviewed } = contentReview([risk, dose, texts, education])
        if (unreviewed) this.error(`${unreviewed} clinical items have not been reviewed. Build stopped.`)
      },
    },
  ],
})
