export async function scenarioProgress(slug, records, role, read) {
  const { book: bookId, property } = records ?? {};
  const book = () => bookId ? read('/books/' + bookId, 'operator') : null;
  const operations = actor => property ? read('/properties/' + property + '/operations', actor) : null;
  switch (slug) {
    case 'agency-close': {
      const model = await book();
      return [
        ['Bank and PayBill statements available', !!model?.statements.bank && !!model.statements.paybill],
        ['Prepared close saved', !!model?.candidate || !!model?.close],
        ['Agency statement shows KSh 16,400 payable', model?.close?.snapshot.proof.totals.available === 1_640_000],
        ['3 July external debit confirmed', model?.payout?.date === '2026-07-03' && model.payout.amount === 1_640_000],
      ];
    }
    case 'owner-close': {
      const model = await book();
      return [
        ['Both statements staged', !!model?.statements.bank && !!model.statements.paybill],
        ['Approved close shows KSh 18,000 available', model?.close?.snapshot.proof.totals.available === 1_800_000],
        ['July opened from the approved close', model?.successor?.period === '2026-07'],
      ];
    }
    case 'reviewer': {
      const model = await book();
      const procedures = bookId ? await read('/books/' + bookId + '/procedures', 'reviewer') : [];
      return [
        ['June rent roll staged', !!model?.rentFile],
        ['Reviewed bills issued', !!model?.issued],
        ['Procedure published or returned', !!procedures?.some(row => row.status === 'published' || row.status === 'draft' && row.reviewNote)],
      ];
    }
    case 'tenant': {
      const model = await operations('tenant');
      return [
        ['Tenant balance and held credit available', model?.finance?.position?.due === 0 && model.finance.position.credit === 260_000],
        ['Both PayBill receipts available', [1_800_000, 600_000].every(amount => model?.finance?.receipts.some(row => row.amount === amount))],
        ['Sample payment enquiry received', !!model?.enquiries.some(row => row.reference === 'DEMO-UNMATCHED-01')],
      ];
    }
    case 'owner-portal': {
      const model = await operations(role === 'delegate' ? 'delegate' : 'owner');
      const statement = model?.finance?.statements.find(row => row.period === '2026-06');
      return [
        ['Approved June statement available', statement?.payable === 1_640_000],
        ['Separate July payout available', statement?.payout?.date === '2026-07-03'],
        ['Delegate can read the approved statement', role === 'delegate' && !!statement],
      ];
    }
    case 'portfolio': {
      const june = await read('/portfolio?period=2026-06', 'operator');
      return [['June report data available', june?.scope?.period === '2026-06' || (june?.totals?.billed ?? 0) > 0]];
    }
    case 'repair': {
      const model = await operations('tenant');
      const repair = model?.repairs.find(row => row.title === 'Kitchen tap leaks');
      return [
        ['Tenant request saved', !!repair],
        ['Caretaker assigned', !!repair?.history.some(row => row.status === 'assigned')],
        ['Field work completed', !!repair?.history.some(row => row.status === 'done')],
        ['Closed with tenant-visible update', repair?.status === 'closed' && !!repair.history.at(-1)?.tenantNote],
      ];
    }
    case 'team': {
      const manager = await operations('manager');
      const tenant = await operations('tenant');
      const inspected = manager?.threads.find(row => row.messages.some(message => message.body === 'The inspection is complete. I recorded the sample findings.'));
      return [
        ['Caretaker reply saved', !!inspected],
        ['Manager read the reply', !!inspected && !inspected.unread],
        ['Notice delivered to the tenant portal', !!tenant?.deliveries.length],
      ];
    }
    default:
      return [];
  }
}
