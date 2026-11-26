import { BUSINESS_MODELS, type BusinessModel } from "./business-models";

export function isBusinessModel(model: string): model is BusinessModel {
  return (BUSINESS_MODELS as readonly string[]).includes(model);
}
