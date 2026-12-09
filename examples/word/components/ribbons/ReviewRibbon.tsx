import { type SceneNode } from '@devansharora18/tardis-ts/scene'
import { BigCommand, Ribbon, RibbonGroup, SmallCommand, office } from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import { readingMinutes, wordCount } from '../../lib/markdown'
import { active, setStatus } from '../../lib/store'

export function ReviewRibbon(): SceneNode {
  return (
    <Ribbon accent={ACCENT} wrap={false}>
      <RibbonGroup label="Proofing">
        <BigCommand
          icon="check"
          label={`${wordCount(active().content)} words`}
          accent={ACCENT}
          onClick={() => setStatus(`${wordCount(active().content)} words`)}
        />
        <BigCommand
          icon="calendar"
          label={`${readingMinutes(active().content)} min read`}
          accent={ACCENT}
          onClick={() => setStatus(`${readingMinutes(active().content)} minute read`)}
        />
        <SmallCommand icon="search" label="Spelling" accent={ACCENT} disabled={true} />
      </RibbonGroup>
      <RibbonGroup label="Comments">
        <BigCommand icon="comment" label="New comment" accent={ACCENT} disabled={true} />
      </RibbonGroup>
    </Ribbon>
  )
}
