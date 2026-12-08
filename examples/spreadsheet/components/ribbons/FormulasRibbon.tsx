import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import {
  BigCommand,
  Ribbon,
  RibbonGroup,
  SmallCommand,
} from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import { aggregate, setShowFormulas, setStatus, showFormulas } from '../../lib/store'

export function FormulasRibbon(): SceneNode {
  return jsx(Ribbon, {
    accent: ACCENT,
    wrap: true,
    children: [
      jsx(RibbonGroup, {
        label: 'Function library',
        children: [
          jsx(BigCommand, {
            icon: 'sum',
            label: 'AutoSum',
            onClick: () => aggregate('SUM'),
            accent: ACCENT,
          }),
          jsx(
            'div',
            { style: { flexDirection: 'column', gap: 1 } },
            jsx(SmallCommand, { icon: 'sum', label: 'AVERAGE', onClick: () => aggregate('AVERAGE'), accent: ACCENT }),
            jsx(SmallCommand, { icon: 'minus', label: 'MIN', onClick: () => aggregate('MIN'), accent: ACCENT }),
            jsx(SmallCommand, { icon: 'plus', label: 'MAX', onClick: () => aggregate('MAX'), accent: ACCENT })
          ),
          jsx(SmallCommand, { icon: 'list', label: 'COUNT', onClick: () => aggregate('COUNT'), accent: ACCENT }),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Auditing',
        children: [
          jsx(BigCommand, {
            icon: 'formula',
            label: 'Show formulas',
            onClick: () => {
              setShowFormulas((value) => !value)
              setStatus(showFormulas() ? 'Showing formulas' : 'Showing results')
            },
            accent: ACCENT,
            active: () => showFormulas(),
          }),
          jsx(SmallCommand, {
            icon: 'check',
            label: 'Recalculate',
            onClick: () => setStatus('Formulas are live and recalculated'),
            accent: ACCENT,
          }),
        ],
      }),
    ],
  })
}
