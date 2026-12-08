import {
  dynamic,
  jsx,
  TextField,
  type SceneEvent,
  type SceneNode,
} from '@devansharora18/tardis-ts/scene'
import { office } from '../../shared/office'
import { ACCENT } from '../lib/model'
import {
  activeRef,
  cells,
  commit,
  draft,
  editing,
  focusGrid,
  formulaWidth,
  rangeLabel,
  setDraft,
  setEditing,
  setStatus,
  showFormulas,
} from '../lib/store'

export function FormulaBar(): SceneNode {
  return jsx(
    'div',
    {
      id: 'formula-bar-row',
      style: {
        height: 35,
        minHeight: 35,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingLeft: 6,
        paddingRight: 6,
        backgroundColor: office.surface,
        borderColor: office.borderSoft,
        borderWidth: 1,
      },
    },
    jsx(
      'div',
      {
        id: 'name-box',
        'aria-label': 'Name box',
        style: {
          width: 96,
          height: 22,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: office.border,
          backgroundColor: office.surface,
        },
      },
      jsx(
        'span',
        { style: { fontSize: 11, color: office.ink } },
        dynamic(() => rangeLabel())
      )
    ),
    jsx(
      'div',
      {
        style: {
          width: 26,
          height: 22,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: office.border,
          backgroundColor: office.chrome,
        },
      },
      jsx(
        'span',
        { style: { fontSize: 12, fontFamily: 'serif', fontStyle: 'italic', color: office.muted } },
        'fx'
      )
    ),
    jsx(TextField, {
      id: 'formula-bar',
      value: () => draft(),
      onChange: setDraft,
      onSubmit: () => {
        commit('down')
        focusGrid()
      },
      ariaLabel: 'Formula bar',
      width: () => formulaWidth(),
      height: 24,
      padding: 3,
      lineHeight: 18,
      fontSize: 12,
      backgroundColor: office.surface,
      color: office.ink,
      placeholderColor: office.dim,
      selectionColor: ACCENT.soft,
      caretColor: ACCENT.main,
      borderWidth: 1,
      borderColor: office.border,
      borderRadius: 0,
      placeholder: 'Value or =SUM(A1:A10)',
      onKeyDown: (event: SceneEvent) => {
        if (event.key === 'Escape') {
          setDraft(cells()[activeRef()] ?? '')
          setEditing(false)
          setStatus('Ready')
        }
      },
      onFocus: () => {
        if (editing()) {
          setEditing(false)
          commit()
        }
      },
    }),
    jsx('div', { style: { flexGrow: 1 } }),
    jsx(
      'span',
      { style: { fontSize: 10, color: office.dim } },
      dynamic(() => (showFormulas() ? 'Showing formulas' : ''))
    )
  )
}
