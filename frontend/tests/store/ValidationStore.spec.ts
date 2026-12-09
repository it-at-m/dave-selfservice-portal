import type { ExternalKnotenarmDto } from "@/api/client";

import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import { useValidationStore } from "@/store/ValidationStore";
import UploadedFileStatus from "@/types/enum/UploadedFileStatus";

describe("ValidationStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("initially: no validations -> isSavingPossible is true", () => {
    const store = useValidationStore();
    // ohne init sollte die computed property true sein
    expect(store.isSavingPossible).toBe(true);
  });

  it("initUploadedFileStatus sets entries to MISSING, when no filenames present", () => {
    const store = useValidationStore();
    const knotenarme = [{ nummer: 1 }, { nummer: 2 }];

    store.initUploadedFileStatus(knotenarme as Array<ExternalKnotenarmDto>);

    // nach init sind alle Einträge MISSING => computed true
    expect(store.isSavingPossible).toBe(true);

    // setze beide auf VALID => computed wird nach erstem Upload false, nach zweitem wieder true
    store.setUploadedFileStatus(knotenarme[0] as any, UploadedFileStatus.VALID);
    expect(store.isSavingPossible).toBe(false);
    store.setUploadedFileStatus(knotenarme[1] as any, UploadedFileStatus.VALID);
    expect(store.isSavingPossible).toBe(true);
  });

  it("initUploadedFileStatus sets entries according to presence of filenames", () => {
    const store = useValidationStore();
    const knotenarme = [
      { nummer: 1, filename: "Knotenarm1.csv" },
      { nummer: 2 },
    ];

    store.initUploadedFileStatus(knotenarme as Array<ExternalKnotenarmDto>);

    // Nur der erste Knotenarm hat Status VALID => computed ist false
    expect(store.isSavingPossible).toBe(false);

    // Setze auch den 2ten Knotenarm auf VALID => computed wird wahr
    store.setUploadedFileStatus(knotenarme[1] as any, UploadedFileStatus.VALID);
    expect(store.isSavingPossible).toBe(true);
  });

  it("setUploadedFileStatus can add/update entries", () => {
    const store = useValidationStore();
    const newKnotenarm = { nummer: 99 };

    // ohne vorheriges init: set fügt Eintrag hinzu
    store.setUploadedFileStatus(
      newKnotenarm as ExternalKnotenarmDto,
      UploadedFileStatus.VALID
    );
    expect(store.isSavingPossible).toBe(true);

    // wenn ein hinzugefügter Eintrag INVALID ist, result false
    const another = { nummer: 100 };
    store.setUploadedFileStatus(
      another as ExternalKnotenarmDto,
      UploadedFileStatus.INVALID
    );
    expect(store.isSavingPossible).toBe(false);

    // setze auf VALID -> true
    store.setUploadedFileStatus(
      another as ExternalKnotenarmDto,
      UploadedFileStatus.VALID
    );
    expect(store.isSavingPossible).toBe(true);
  });

  it("isSavingPossible requires all entries MISSING or all VALID (1)", () => {
    const store = useValidationStore();
    const knotenarme = [{ nummer: 1 }, { nummer: 2 }, { nummer: 3 }];

    store.initUploadedFileStatus(knotenarme as Array<ExternalKnotenarmDto>);

    // alle MISSING -> true
    expect(store.isSavingPossible).toBe(true);

    // setze zwei VALID, eines immer noch MISSING -> false
    store.setUploadedFileStatus(
      knotenarme[0] as ExternalKnotenarmDto,
      UploadedFileStatus.VALID
    );
    store.setUploadedFileStatus(
      knotenarme[1] as ExternalKnotenarmDto,
      UploadedFileStatus.VALID
    );
    expect(store.isSavingPossible).toBe(false);

    // setze letztes VALID -> true
    store.setUploadedFileStatus(
      knotenarme[2] as ExternalKnotenarmDto,
      UploadedFileStatus.VALID
    );
    expect(store.isSavingPossible).toBe(true);
  });

  it("isSavingPossible requires all entries MISSING or all VALID (2)", () => {
    const store = useValidationStore();
    const knotenarme = [{ nummer: 1 }, { nummer: 2 }];

    store.initUploadedFileStatus(knotenarme as Array<ExternalKnotenarmDto>);

    // nach init alle Files MISSING -> isSavingPossible true
    expect(store.isSavingPossible).toBe(true);

    // Dateien hochladen (beide INVALID) -> isSavingPossible false
    store.setUploadedFileStatus(
      knotenarme[0] as ExternalKnotenarmDto,
      UploadedFileStatus.INVALID
    );
    store.setUploadedFileStatus(
      knotenarme[1] as ExternalKnotenarmDto,
      UploadedFileStatus.INVALID
    );
    expect(store.isSavingPossible).toBe(false);

    // Beide Dateien löschen -> isSavingPossible true
    store.setUploadedFileStatus(
      knotenarme[0] as ExternalKnotenarmDto,
      UploadedFileStatus.MISSING
    );
    store.setUploadedFileStatus(
      knotenarme[1] as ExternalKnotenarmDto,
      UploadedFileStatus.MISSING
    );
    expect(store.isSavingPossible).toBe(true);

    // Dateien erneut hochladen (beide VALID) -> isSavingPossible true
    store.setUploadedFileStatus(
      knotenarme[0] as ExternalKnotenarmDto,
      UploadedFileStatus.VALID
    );
    store.setUploadedFileStatus(
      knotenarme[1] as ExternalKnotenarmDto,
      UploadedFileStatus.VALID
    );
    expect(store.isSavingPossible).toBe(true);
  });

  it("isSavingPossible requires pendingUploadedFileReads to be 0", () => {
    const store = useValidationStore();
    const knotenarme = [{ nummer: 1 }, { nummer: 2 }, { nummer: 3 }];

    store.initUploadedFileStatus(knotenarme as Array<ExternalKnotenarmDto>);
    store.initPendingUploadedFileReads();

    // alle Knotenarme haben Status MISSING -> true
    expect(store.isSavingPossible).toBe(true);

    // lese zwei Dateien
    store.startUploadedFileRead();
    store.startUploadedFileRead();
    store.finishUploadedFileRead();
    store.finishUploadedFileRead();

    // setze zwei VALID, eine MISSING -> false
    store.setUploadedFileStatus(
      knotenarme[0] as ExternalKnotenarmDto,
      UploadedFileStatus.VALID
    );
    store.setUploadedFileStatus(
      knotenarme[1] as ExternalKnotenarmDto,
      UploadedFileStatus.VALID
    );
    expect(store.isSavingPossible).toBe(false);

    // lese dritte Datei
    store.startUploadedFileRead();

    // setze letzte Datei VALID; Lesen noch nicht abgeschlossen (unrealistisch, nur für Test) -> false
    store.setUploadedFileStatus(
      knotenarme[2] as ExternalKnotenarmDto,
      UploadedFileStatus.VALID
    );
    expect(store.isSavingPossible).toBe(false);

    // Lesen abschließen -> true
    store.finishUploadedFileRead();
    expect(store.isSavingPossible).toBe(true);
  });
});
