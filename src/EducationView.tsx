import { topics } from './content'
import { cite } from './plan'
import { s } from './strings'

const t = s.education

// Without onChange the topics are read only.
export function EducationView({ chosen, onChange }: { chosen: string[]; onChange?: (ids: string[]) => void }) {
  const addable = topics.filter((topic) => topic.items.length)
  return (
    <>
      {topics.map((topic) => {
        const added = chosen.includes(topic.id)
        const action = added ? t.remove : t.add
        return (
          <section key={topic.id} className={`card topic ${topic.id}`}>
            <h2>{topic.title}</h2>
            {topic.items.length > 0 && (
              <ul>
                {topic.items.map((i) => (
                  <li key={i.value}>
                    {i.value} {cite(i)}
                  </li>
                ))}
              </ul>
            )}
            {topic.links?.map((l) => (
              <p key={l.url}>
                <a href={l.url} target="_blank" rel="noreferrer">
                  {l.label} {t.newTab}
                </a>
              </p>
            ))}
            {onChange && topic.items.length > 0 && (
              <button
                type="button"
                className="pill"
                aria-label={`${action}: ${topic.title}`}
                onClick={() => onChange(added ? chosen.filter((id) => id !== topic.id) : [...chosen, topic.id])}
              >
                {action}
              </button>
            )}
          </section>
        )
      })}
      {onChange && (
        <button type="button" className="pill wide" onClick={() => onChange(addable.map((topic) => topic.id))}>
          {t.addAll}
        </button>
      )}
    </>
  )
}
