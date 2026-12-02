import { kes, dayLabel } from '../../lib/format.mjs';
import { Amount, CommandForm, Field, Note, Panel, Reveal, Select, Status } from './forms.jsx';

export function Expenses({ model, send, busy, target }) {
  const decide = ['operator', 'finance'].includes(model.role);
  return <Panel title="Property expenses" subtitle="Review the expense before recording externally completed payment in the bank statement.">
    <Reveal label="Add an expense" id="new-expense"><CommandForm label="Submit for approval" busy={busy} amounts={['amount']} run={input => send('expense-create', input)}>
      <Field name="title" label="Expense description" maxLength={120} />
      <div className="pilot-form-grid">
        <Amount label="Amount (KSh)" /><Field name="reference" label="Supplier invoice or evidence reference" maxLength={80} />
        <Select name="repair" label="Link a repair" required={false} placeholder="No repair" items={model.repairs.map(repair => [repair.id, repair.title])} />
      </div>
    </CommandForm></Reveal>
    {[...model.expenses].reverse().map(row => {
      const posted = model.postedExpenses?.find(item => item.reference.toUpperCase() === row.reference && item.amount === row.amount && item.date >= row.at.slice(0, 10));
      return <details className="pilot-disclosure ops-record" id={row.id} key={row.id} open={target === row.id || undefined}>
        <summary><span><strong>{row.title}</strong> · {kes(row.amount)}</span><Status state={row.status} label={posted ? 'Matched in approved bank evidence' : undefined} /></summary>
        <div className="stack-tight"><p>{row.reference} · {dayLabel(row.at)}</p>{row.review && <p>{row.review.by} · {row.review.note}</p>}
          {row.status === 'approved' && !posted && <p className="muted">Match the supplier reference and amount in the bank evidence.</p>}
          {posted && <p className="muted">Bank debit dated {dayLabel(posted.date)}</p>}
          {row.status === 'review' && decide && (model.mode !== 'agency_managed' || !row.mine) && <CommandForm label="Save expense review" busy={busy}
            run={input => send('expense-decision', { ...input, id: row.id })}>
            <Select name="decision" label="Decision" items={[[ 'approved', 'Approve expense'], ['returned', 'Return for correction']]} />
            <Note label="Review note" />
          </CommandForm>}
          {row.status === 'returned' && row.mine && <CommandForm label="Resubmit expense" busy={busy} amounts={['amount']}
            run={input => send('expense-resubmit', { ...input, id: row.id })} reset={false}>
            <Field name="title" label="Expense description" maxLength={120} defaultValue={row.title} /><Amount value={row.amount} label="Correct amount (KSh)" />
          </CommandForm>}
        </div>
      </details>;
    })}
    {!model.expenses.length && <p className="muted">No expenses recorded for this property.</p>}
  </Panel>;
}
