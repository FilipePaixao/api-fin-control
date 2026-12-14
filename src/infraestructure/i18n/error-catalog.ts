import { EErrorCode } from '../../domain/common/errors/enums/EErrorCode';

export const SUPPORTED_LANGUAGES = ['en', 'pt-BR', 'es'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

const entry = (
  en: string,
  ptBR: string,
  es: string,
): Record<Language, string> => ({ en, 'pt-BR': ptBR, es });

export const ErrorCatalog: Record<EErrorCode, Record<Language, string>> = {
  [EErrorCode.DATABASE_ERROR]: entry(
    'We could not read or save your data.',
    'Não conseguimos ler ou salvar seus dados.',
    'No pudimos leer ni guardar sus datos.',
  ),
  [EErrorCode.FIELD_INVALID]: entry(
    'One of the submitted fields is not valid.',
    'Um dos campos enviados não é válido.',
    'Uno de los campos enviados no es válido.',
  ),
  [EErrorCode.INTERNAL_ERROR]: entry(
    'Something went wrong on our side.',
    'Algo deu errado do nosso lado.',
    'Algo salió mal de nuestro lado.',
  ),
  [EErrorCode.RESOURCE_CONFLICT]: entry(
    'There is already a record with this data.',
    'Já existe um registro com esses dados.',
    'Ya existe un registro con estos datos.',
  ),
  [EErrorCode.RESOURCE_NOT_FOUND]: entry(
    'We could not find what you asked for.',
    'Não encontramos o que você pediu.',
    'No encontramos lo que solicitó.',
  ),
  [EErrorCode.AUTH_INVALID_CREDENTIALS]: entry(
    'Email and password do not match.',
    'E-mail e senha não conferem.',
    'El correo y la contraseña no coinciden.',
  ),
  [EErrorCode.AUTH_TOKEN_EXPIRED]: entry(
    'Your session has expired. Sign in again.',
    'Sua sessão expirou. Entre de novo.',
    'Su sesión expiró. Ingrese otra vez.',
  ),
  [EErrorCode.AUTH_TOKEN_REVOKED]: entry(
    'This session was ended. Sign in again.',
    'Esta sessão foi encerrada. Entre de novo.',
    'Esta sesión fue cerrada. Ingrese otra vez.',
  ),
  [EErrorCode.AUTH_UNAUTHORIZED]: entry(
    'Sign in to access this resource.',
    'Entre na sua conta para acessar este recurso.',
    'Ingrese a su cuenta para acceder a este recurso.',
  ),
  [EErrorCode.ADDRESS_INVALID_NUMBER]: entry(
    'The address needs a number.',
    'O endereço precisa de um número.',
    'La dirección necesita un número.',
  ),
  [EErrorCode.ADDRESS_INVALID_STATE]: entry(
    'The state must be a two-letter code.',
    'O estado deve ser uma sigla de duas letras.',
    'El estado debe ser un código de dos letras.',
  ),
  [EErrorCode.ADDRESS_INVALID_ZIP_CODE]: entry(
    'The zip code must have eight digits.',
    'O CEP deve ter oito dígitos.',
    'El código postal debe tener ocho dígitos.',
  ),
  [EErrorCode.ONBOARDING_INVALID_STATE]: entry(
    'This step is not available yet. Follow the onboarding order.',
    'Esta etapa ainda não está disponível. Siga a ordem do cadastro.',
    'Este paso aún no está disponible. Siga el orden del registro.',
  ),
  [EErrorCode.CREDIT_CARD_IN_USE]: entry(
    'This card still has expenses linked to it.',
    'Este cartão ainda tem despesas vinculadas.',
    'Esta tarjeta todavía tiene gastos vinculados.',
  ),
  [EErrorCode.IMPORT_INVALID_PDF]: entry(
    'The uploaded file is not a readable PDF.',
    'O arquivo enviado não é um PDF legível.',
    'El archivo enviado no es un PDF legible.',
  ),
  [EErrorCode.IMPORT_NO_TEXT]: entry(
    'The PDF has no selectable text. Scanned files are not supported.',
    'O PDF não tem texto selecionável. Arquivos escaneados não são aceitos.',
    'El PDF no tiene texto seleccionable. No se aceptan archivos escaneados.',
  ),
  [EErrorCode.IMPORT_NO_TRANSACTIONS]: entry(
    'We found no transactions in a supported layout.',
    'Não achamos transações em um formato suportado.',
    'No encontramos transacciones en un formato compatible.',
  ),
};
