import { SectionHead } from '../../shared/SectionHead'
import { GITHUB, TESTS } from '../lib/content'

export function Tested() {
  return (
    <section className="section" id="tested">
      <SectionHead index="08" title="Tested" note="What passes today" />
      <ul className="test-list">
        {TESTS.map((item) => (
          <li key={item}>
            <span className="test-mark" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>
      <p className="note">
        Run npm test and cargo test --workspace. Test sources live in{' '}
        <a href={`${GITHUB}/tree/main/test`}>test/</a> and{' '}
        <a href={`${GITHUB}/tree/main/native/crates`}>native/crates</a>.
      </p>
    </section>
  )
}
