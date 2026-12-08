import assert from "node:assert/strict";
import * as tripStoreMod from "./trip-store";

declare function describe(name: string, fn: () => void): void;
declare function it(name: string, fn: () => void): void;

describe("Review Focus #4 — Per-conference trip store hydration lock & browse non-pollution", () => {
  it("never pollutes workflow archive on pure browse, preserves custom prices across switches & gates auto-save during hydration", () => {
    const canAutoSave = (tripStoreMod as Record<string, unknown>).canAutoSaveWorkflow as
      | ((state: unknown, confId: string) => boolean)
      | undefined;
    assert.equal(typeof canAutoSave, "function", "canAutoSaveWorkflow helper must be exported");

    const store = tripStoreMod.useTripStore;
    store.getState().clearLocalPlan();
    store.setState({ hydrated: true });

    // 1. Visiting iclr-2027 without substantive edits must NOT mark it for cloud workflow creation
    store.getState().updateIntent({ conferenceId: "iclr-2027" });
    const afterBrowse = store.getState() as unknown as {
      hasSubstantiveEditByConf?: Record<string, boolean>;
      hydratingConfId?: string | null;
    };
    assert.ok(!afterBrowse.hasSubstantiveEditByConf?.["iclr-2027"], "browsing must not mark substantive edit");
    assert.equal(canAutoSave!(store.getState(), "iclr-2027"), false);

    // 2. Setting custom hotel & flight price on aaai-2027, switching away, and switching back MUST preserve values!
    store.getState().updateIntent({ conferenceId: "aaai-2027" });
    store.getState().setCustomHotelNightlyCny(980);
    store.getState().setCustomFlightCny(7600);
    store.getState().setUserBudgetCapCny(24000);
    assert.equal(canAutoSave!(store.getState(), "aaai-2027"), true);

    store.getState().updateIntent({ conferenceId: "iclr-2027" });
    assert.equal(store.getState().customHotelNightlyCny, null, "unvisited iclr-2027 starts clean");

    store.getState().updateIntent({ conferenceId: "aaai-2027" });
    assert.equal(store.getState().customHotelNightlyCny, 980, "aaai-2027 customHotelNightlyCny must be preserved");
    assert.equal(store.getState().customFlightCny, 7600, "aaai-2027 customFlightCny must be preserved");
    assert.equal(store.getState().userBudgetCapCny, 24000, "aaai-2027 userBudgetCapCny must be preserved");

    // 3. While hydratingConfId === "cvpr-2027", auto-save gate MUST return false until applyConferenceWorkflow finishes
    const setHydrating = (store.getState() as unknown as { setHydratingConfId?: (id: string | null) => void })
      .setHydratingConfId;
    const applyWf = (
      store.getState() as unknown as {
        applyConferenceWorkflow?: (
          confId: string,
          wf: { intent?: Record<string, unknown>; checkState?: Record<string, boolean> }
        ) => void;
      }
    ).applyConferenceWorkflow;
    assert.equal(typeof setHydrating, "function");
    assert.equal(typeof applyWf, "function");

    store.getState().updateIntent({ conferenceId: "cvpr-2027" });
    setHydrating!("cvpr-2027");
    assert.equal(canAutoSave!(store.getState(), "cvpr-2027"), false);

    applyWf!("cvpr-2027", {
      intent: {
        customHotelNightlyCny: 1250,
        customFlightCny: 8900,
        customVisaCny: 0,
        customRegistrationCny: 4100,
        roommatesCount: 3,
        extraBufferCny: 800,
        grantOffsetCny: 2500,
        nights: 6,
      },
      checkState: { "reg-cvpr": true },
    });
    assert.equal(store.getState().customHotelNightlyCny, 1250);
    assert.equal(store.getState().customFlightCny, 8900);
    assert.equal(store.getState().customVisaCny, 0, "0-CNY existing visa override must be preserved");
    assert.equal(store.getState().customRegistrationCny, 4100);
    assert.equal(store.getState().roommatesCount, 3);
    assert.equal(store.getState().extraBufferCny, 800);
    assert.equal(store.getState().grantOffsetCny, 2500);
    assert.equal(store.getState().nights, 6);
    assert.equal(canAutoSave!(store.getState(), "cvpr-2027"), true);

    // 4. Toggling splitRoom/roommatesCount MUST NOT wipe customHotelNightlyCny, and resetCustomBudgetOverrides clears cleanly
    store.getState().setRoommatesCount(2);
    assert.equal(store.getState().customHotelNightlyCny, 1250);
    assert.equal(store.getState().splitRoom, true);
    store.getState().resetCustomBudgetOverrides();
    assert.equal(store.getState().customVisaCny, null);
    assert.equal(store.getState().customHotelNightlyCny, null);
    assert.equal(store.getState().grantOffsetCny, null);

    // 5. setTripDateRange syncs nights & per-conf range cleanly even when targeting another conference (Homepage flow)
    store.getState().setTripDateRange("2027-02-18", "2027-02-22", "aaai-2027");
    assert.equal(store.getState().tripDateRangeByConf["aaai-2027"]?.startDate, "2027-02-18");
    assert.equal(store.getState().tripDateRangeByConf["aaai-2027"]?.endDate, "2027-02-22");
    assert.equal(store.getState().byConf["aaai-2027"]?.nights, 4);
    store.getState().updateIntent({ conferenceId: "aaai-2027" });
    assert.equal(store.getState().nights, 4, "restoring aaai-2027 must reflect custom 4-night stay");

    // 6. Per-conference visaStatus isolation + US visa auto-sync + clearing 0-CNY custom visa on revert
    assert.equal(store.getState().visaStatus, "not_ready");
    store.getState().setVisaStatus("approved");
    assert.equal(store.getState().visaStatus, "approved");
    assert.equal(store.getState().byConf["aaai-2027"]?.visaStatus, "approved");

    store.getState().updateIntent({ conferenceId: "iclr-2027" });
    assert.equal(store.getState().visaStatus, "not_ready", "switching to iclr-2027 must keep independent visaStatus");

    store.getState().setVisaStatus("approved");
    assert.equal(store.getState().visaStatus, "approved");
    assert.ok(store.getState().intent.visasHeld.includes("US"), "marking US conference approved must also enable US visa held");

    store.getState().setCustomVisaCny(0);
    store.getState().setVisaStatus("not_ready");
    assert.equal(store.getState().visaStatus, "not_ready");
    assert.equal(store.getState().customVisaCny, null, "reverting to not_ready clears 0-CNY override to restore visa estimate");

    store.getState().updateIntent({ conferenceId: "aaai-2027" });
    assert.equal(store.getState().visaStatus, "approved", "returning to aaai-2027 restores its approved visa status");
  });
});
