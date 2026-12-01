import doseData from '../clinical/dose.json'
import educationData from '../clinical/education.json'
import riskData from '../clinical/risk.json'
import textData from '../clinical/texts.json'
import { version } from '../package.json'
import type { DoseData } from './dose'
import { contentReview, type Texts, type Topic } from './plan'
import type { Question } from './risk'

export const questions = riskData as Question[]
export const dose = doseData as DoseData
export const texts = textData as Texts
export const topics = educationData as Topic[]
export const review = contentReview([riskData, doseData, textData, educationData])
export const contentVersion = version
// Unreviewed content is for development only. vite.config.ts also refuses to build it.
export const includeUnverified = import.meta.env.DEV
