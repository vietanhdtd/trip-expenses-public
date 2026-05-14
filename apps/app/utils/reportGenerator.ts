import { Budget } from "@/hooks/budgets"
import { Expense } from "@/hooks/expense"
import { translate } from "@/i18n"
import { formatCurrencyAmount } from "@/utils/currency"
import dayjs from "dayjs"

type TGenerate = {
  memberName: string
  tripName: string
  totalExpense: number
  totalBudget: number
  remaining: number
  expenses: Expense[]
  budgets: Budget[]
  currencyCode?: string | null
}

export const generateHtmlContent = ({
  memberName,
  tripName,
  totalBudget,
  totalExpense,
  remaining,
  expenses,
  budgets,
  currencyCode,
}: TGenerate) => {
  const moneyFormat = (num: number) => formatCurrencyAmount(num, currencyCode)
  return `<!DOCTYPE html>
  <html lang="en">
  <head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Expense Report</title>
  <style>
      body {
          font-family: Arial, sans-serif;
      }
      table {
          width: 100%;
          border-collapse: collapse;
      }
      th, td {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: left;
      }
      th {
          background-color: #f2f2f2;
      }
      tbody tr:nth-child(odd) {
          background-color: #f9f9f9;
      }
      tbody tr:nth-child(even) {
          background-color: #eff0f1;
      }
      tfoot tr {
          background-color: #d1d1d1;
          font-weight: bold;
      }
      .summary {
          margin: 10px 0;
          font-size: 1.1em;
      }
      .highlight {
          font-weight: bold;
          font-size: 1.4em;
          color: red; /* Highlight color, can change based on preference */
      }
      .header-info {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
      }
      .header-info h2, .header-info div {
          margin: 0;
      }
      .note {
        font-size: 0.8em;
        color: #666;
        margin-top: 20px;
        text-align: end;
      }
      .text-center {
        text-align: center;
      }
      .text-end {
        text-align: end;
      }
      .members {
        width: 10%;
      }
      .notes {
        width: 40%;
      }
      @page {
        margin: 20px;
      }
  </style>
  </head>
  <body>
    <div class="header-info">
      <h2>${memberName}</h2>
      <h2>${tripName}</h2>
  </div>
  <hr />
  <div class="summary">
  ${translate("totalBudget")}: ${moneyFormat(totalBudget)}
  </div>
  <div class="summary">
    ${translate("totalSpending")}: ${moneyFormat(totalExpense)}
  </div>
  <div class="summary highlight">
  ${translate("remaining")}: ${moneyFormat(remaining)}
  </div>
  <hr />

  <h3> ${translate("budgets")}:</h3>
  <table>
      <thead>
    <tr>
      <th class="members">${translate("date")}</th>
      <th>${translate("note")}</th>
      <th class="text-center">${translate("amount")}</th>
    </tr>
      </thead>
      <tbody>
      ${budgets
        .map(
          (b) => `<tr>
      <td>${dayjs(b.date).format("DD/MM/YYYY")}</td>
      <td>${b.note || " "}</td>
      <td class="text-center">${moneyFormat(b.amount || 0)}</td>
  </tr>`,
        )
        .join(" ")}
      </tbody>
      <tfoot>
      <tr>
      <td colspan="2">${translate("total")}</td>
      <td class="text-center">${moneyFormat(totalBudget)}</td>
  </tr>
      </tfoot>
  </table>

  <h3> ${translate("allExpense")}:</h3>
  <table>
      <thead>
          <tr>
              <th>${translate("date")}</th>
              <th>${translate("note")}</th>
              <th class="text-center members">${translate("members")}</th>
              <th class="text-center">${translate("amount")}</th>
              <th class="text-center">${translate("amountByMember")}</th>
          </tr>
      </thead>
      <tbody>
      ${expenses
        .map(
          (e) =>
            `<tr>
        <td class="members">${dayjs(e.date).format("DD/MM/YYYY")}</td>
        <td class="notes">${e.note || e.categories?.name || " "}</td>
        <td class="text-center members">${e.participantIds?.length ?? 0}</td>
        <td class="text-center">${moneyFormat(e.amount)}</td>
        <td class="text-end">${moneyFormat(e.amount / (e.participantIds?.length || 1))}</td>
      </tr>`,
        )
        .join(" ")}
      </tbody>
      <tfoot>
          <tr>
              <td colspan="4">${translate("total")}</td>
              <td class="text-center">${moneyFormat(totalExpense)}</td>
          </tr>
      </tfoot>
  </table>
<p class="note">Tất cả thu chi được ghi lại bởi @dangnhi02 - Nhi Thu Chi</p>
  </body>
  </html>`
}
