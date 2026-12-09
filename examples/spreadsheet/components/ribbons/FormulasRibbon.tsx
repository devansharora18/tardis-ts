import { type SceneNode } from '@devansharora18/tardis-ts/scene'
import { BigCommand, Ribbon, RibbonGroup, SmallCommand } from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import { aggregate, setShowFormulas, setStatus, showFormulas } from '../../lib/store'

export function FormulasRibbon(): SceneNode {
  return (
    <Ribbon accent={ACCENT} wrap={true}>
      <RibbonGroup label="Function library">
        <BigCommand icon="sum" label="AutoSum" onClick={() => aggregate('SUM')} accent={ACCENT} />
        <div style={{ flexDirection: 'column', gap: 1 }}>
          <SmallCommand
            icon="sum"
            label="AVERAGE"
            onClick={() => aggregate('AVERAGE')}
            accent={ACCENT}
          />
          <SmallCommand icon="minus" label="MIN" onClick={() => aggregate('MIN')} accent={ACCENT} />
          <SmallCommand icon="plus" label="MAX" onClick={() => aggregate('MAX')} accent={ACCENT} />
        </div>
        <SmallCommand
          icon="list"
          label="COUNT"
          onClick={() => aggregate('COUNT')}
          accent={ACCENT}
        />
      </RibbonGroup>
      <RibbonGroup label="Auditing">
        <BigCommand
          icon="formula"
          label="Show formulas"
          onClick={() => {
            setShowFormulas((value) => !value)
            setStatus(showFormulas() ? 'Showing formulas' : 'Showing results')
          }}
          accent={ACCENT}
          active={() => showFormulas()}
        />
        <SmallCommand
          icon="check"
          label="Recalculate"
          onClick={() => setStatus('Formulas are live and recalculated')}
          accent={ACCENT}
        />
      </RibbonGroup>
    </Ribbon>
  )
}
