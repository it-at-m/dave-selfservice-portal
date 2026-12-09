import type {
  BackendIdDto,
  ExternalZaehlungDto,
  UpdateStatusDto,
} from "@/api/client";

import { ZaehlungControllerApi } from "@/api/client";
import createBackendApiConfiguration from "@/api/util/BackendApiConfiguration";
import BaseUrlProvider from "@/api/util/BaseUrlProvider";
import { handleOpenApiError } from "@/api/util/OpenApiErrorHandler";

export default class ZaehlungService {
  private static readonly ENDPOINT = `${BaseUrlProvider.getBaseUrl()}/api/dave-backend-service`;
  private static readonly API = new ZaehlungControllerApi(
    createBackendApiConfiguration(this.ENDPOINT)
  );

  static saveExternalZaehlung(data: ExternalZaehlungDto) {
    return handleOpenApiError(
      this.API.saveExternalZaehlung({
        externalZaehlungDto: data,
      }).then((response) => response),
      "Beim Speichern der Zählung ist ein Fehler aufgetreten. Bitte Daten kontrollieren."
    );
  }

  static updateStatus(updateStatusDto: UpdateStatusDto): Promise<BackendIdDto> {
    return handleOpenApiError(
      this.API.updateStatus({
        updateStatusDto: updateStatusDto,
      }).then((response) => response),
      "Beim Speichern der Zählung ist ein Fehler aufgetreten. Bitte Daten kontrollieren."
    );
  }

  static getAllRelevantZaehlungen(): Promise<Array<ExternalZaehlungDto>> {
    return handleOpenApiError(
      this.API.getZaehlungenForExternal(),
      "Beim Laden der Zählung ist ein Fehler aufgetreten."
    );
  }
}
