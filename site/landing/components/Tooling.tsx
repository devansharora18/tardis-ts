import { CodeBlock } from '../../shared/CodeBlock'
import { SectionHead } from '../../shared/SectionHead'

const COMMANDS = `$ npx create-tardis-app my-app  # pick a template: counter, form, 100k-row sheet
$ tardis-ts dev               # native restart loop or web reload
$ tardis-ts build --target web
$ tardis-ts run               # open a native window
$ tardis-ts screenshot        # headless PNG of the native render`

export function Tooling() {
  return (
    <section className="section" id="tooling">
      <SectionHead index="06" title="Tooling" note="One CLI, start to finish" />
      <p className="section-lede">This site is a Tardis TS app.</p>
      <CodeBlock source={COMMANDS} filename="terminal" language="sh" />
    </section>
  )
}
