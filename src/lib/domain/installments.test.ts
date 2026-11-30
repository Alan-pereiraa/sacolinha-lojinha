import { describe, expect, it } from "vitest";
import { formatBRL } from "@/lib/domain/format";
import {
  addDays,
  addMonthsClamped,
  buildReminderMessage,
  daysBetween,
  dueLabel,
  installmentSchedule,
  installmentStatus,
  todayBrazil,
} from "@/lib/domain/installments";

const TODAY = "2026-11-29";

describe("todayBrazil", () => {
  it("uses the São Paulo calendar day", () => {
    expect(todayBrazil(new Date("2026-11-30T02:00:00Z"))).toBe("2026-11-29");
    expect(todayBrazil(new Date("2026-11-30T03:00:00Z"))).toBe("2026-11-30");
  });
});

describe("daysBetween and date helpers", () => {
  it("counts calendar days", () => {
    expect(daysBetween("2026-11-29", "2026-12-29")).toBe(30);
    expect(daysBetween("2026-12-01", "2026-11-29")).toBe(-2);
  });

  it("adds days across months", () => {
    expect(addDays("2026-11-29", 30)).toBe("2026-12-29");
  });

  it("clamps the day when the next month is shorter", () => {
    expect(addMonthsClamped("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsClamped("2026-01-31", 2)).toBe("2026-03-31");
  });
});

describe("installmentSchedule (same cases as finalize_sale)", () => {
  it("puts the rounding difference in the last installment", () => {
    const schedule = installmentSchedule({ total: 200, count: 3, today: TODAY, firstDueOn: "2026-12-10" });
    expect(schedule.map((i) => i.amount)).toEqual([66.66, 66.66, 66.68]);
  });

  it("is due monthly from the first due date", () => {
    const schedule = installmentSchedule({ total: 90, count: 3, today: TODAY, firstDueOn: "2027-01-31" });
    expect(schedule.map((i) => i.dueOn)).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
  });

  it("defaults the first due date to 30 days from today", () => {
    const [first] = installmentSchedule({ total: 50, count: 1, today: TODAY });
    expect(first).toEqual({ number: 1, amount: 50, dueOn: "2026-12-29" });
  });

  it("spreads installments until the bag return date", () => {
    const schedule = installmentSchedule({ total: 200, count: 3, today: TODAY, dueByBagReturn: "2026-12-29" });
    expect(schedule.map((i) => i.dueOn)).toEqual(["2026-12-09", "2026-12-19", "2026-12-29"]);
  });

  it("uses today when the bag return date already passed", () => {
    const schedule = installmentSchedule({ total: 20, count: 2, today: TODAY, dueByBagReturn: "2026-11-01" });
    expect(schedule.map((i) => i.dueOn)).toEqual([TODAY, TODAY]);
  });
});

describe("dueLabel", () => {
  it("describes the due date relative to today", () => {
    expect(dueLabel(TODAY, TODAY)).toBe("vence hoje");
    expect(dueLabel("2026-11-30", TODAY)).toBe("vence amanhã");
    expect(dueLabel("2026-12-05", TODAY)).toBe("vence em 05/12");
    expect(dueLabel("2026-11-20", TODAY)).toBe("venceu em 20/11");
  });
});

describe("installmentStatus", () => {
  it.each([
    [{ dueOn: "2026-11-01", paidAt: "2026-11-02T10:00:00Z" }, "paid"],
    [{ dueOn: "2026-11-28", paidAt: null }, "overdue"],
    [{ dueOn: TODAY, paidAt: null }, "today"],
    [{ dueOn: "2026-12-06", paidAt: null }, "soon"],
    [{ dueOn: "2026-12-07", paidAt: null }, "later"],
  ] as const)("%o is %s", (installment, status) => {
    expect(installmentStatus(installment, TODAY)).toBe(status);
  });
});

describe("buildReminderMessage", () => {
  const data = { customerName: "Juliana Costa", storeName: "Mania", number: 1, installmentCount: 3, amount: 33.3, dueOn: TODAY };

  it("fills the default template with the first name, installment, amount and pix key", () => {
    expect(buildReminderMessage(null, { ...data, pixKey: "pix@mania.com" }, TODAY)).toBe(
      `Oi, Juliana! Tudo bem? Passando para lembrar do seu caderninho na Mania: parcela 1/3 de ${formatBRL(33.3)}, que vence hoje. Se preferir, o Pix é: pix@mania.com. Qualquer dúvida é só me chamar!`,
    );
  });

  it("drops the pix sentence when there is no key", () => {
    expect(buildReminderMessage(null, data, TODAY)).toContain("que vence hoje. Qualquer dúvida");
  });

  it("calls a single installment 'única' and handles a missing name", () => {
    const text = buildReminderMessage("{nome}: parcela {parcela}, {vencimento}", { ...data, customerName: null, installmentCount: 1 }, TODAY);
    expect(text).toBe("tudo bem: parcela única, 29/11/2026");
  });
});
