"use server";

import { revalidatePath } from "next/cache";
import {
  createAdminFilm,
  createAdminRoom,
  createAdminSession,
  deleteAdminFilm,
  deleteAdminRoom,
  deleteAdminSession,
  updateAdminFilm,
  updateAdminRoom,
  updateAdminSession,
  type FilmWriteData,
  type RoomWriteData,
  type SessionWriteData,
} from "@/lib/cinema-api";

type ActionResult = { ok: true } | { ok: false; message: string };
type FormValues = Record<string, string>;

function requiredText(values: FormValues, field: string, label: string) {
  const value = values[field]?.trim();
  if (!value) throw new Error(`O campo ${label} é obrigatório.`);
  return value;
}

function optionalText(values: FormValues, field: string) {
  const value = values[field]?.trim();
  return value || undefined;
}

function integerValue(
  values: FormValues,
  field: string,
  label: string,
  minimum?: number,
) {
  const rawValue = values[field]?.trim();
  if (!rawValue) throw new Error(`${label} é obrigatório.`);
  const value = Number(rawValue);
  if (
    !Number.isInteger(value) ||
    (minimum !== undefined && value < minimum)
  ) {
    throw new Error(
      minimum === undefined
        ? `${label} deve ser um número inteiro.`
        : `${label} deve ser um número inteiro maior ou igual a ${minimum}.`,
    );
  }
  return value;
}

function isoDateValue(values: FormValues, field: string, label: string) {
  const value = requiredText(values, field, label);
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || !value.endsWith("Z")) {
    throw new Error(`${label} deve ser uma data válida em formato ISO.`);
  }
  return date.toISOString();
}

function validId(id: number | null) {
  if (
    id !== null &&
    (!Number.isSafeInteger(id) || id < 1)
  ) {
    throw new Error("Identificador inválido.");
  }
}

function errorResult(error: unknown): ActionResult {
  return {
    ok: false,
    message:
      error instanceof Error
        ? error.message
        : "Não foi possível concluir a operação.",
  };
}

function refreshAdminPages() {
  revalidatePath("/admin");
  revalidatePath("/admin/filmes");
  revalidatePath("/admin/salas");
  revalidatePath("/admin/sessoes");
  revalidatePath("/");
  revalidatePath("/filmes/[id]");
}

export async function saveFilm(
  id: number | null,
  values: FormValues,
): Promise<ActionResult> {
  try {
    validId(id);
    const data: FilmWriteData = {
      titulo: requiredText(values, "titulo", "título"),
      sinopse: optionalText(values, "sinopse") ?? null,
      classificacao: requiredText(values, "classificacao", "classificação"),
      duracaoMinutos: integerValue(values, "duracaoMinutos", "Duração", 1),
      genero: requiredText(values, "genero", "gênero"),
      idioma: requiredText(values, "idioma", "idioma"),
      dataLancamento: isoDateValue(
        values,
        "dataLancamento",
        "Data de lançamento",
      ),
      trailer: optionalText(values, "trailer") ?? null,
      status: integerValue(values, "status", "Status"),
    };

    if (id === null) await createAdminFilm(data);
    else await updateAdminFilm(id, data);
    refreshAdminPages();
    return { ok: true };
  } catch (error) {
    return errorResult(error);
  }
}

export async function saveRoom(
  id: number | null,
  values: FormValues,
): Promise<ActionResult> {
  try {
    validId(id);
    const nome = requiredText(values, "nome", "nome");
    if (nome.length > 150) {
      throw new Error("O nome da sala deve ter no máximo 150 caracteres.");
    }

    const tipoSala = requiredText(values, "tipoSala", "tipo de sala");
    if (!["2D", "3D", "IMAX"].includes(tipoSala)) {
      throw new Error("Selecione um tipo de sala válido.");
    }

    const data: RoomWriteData = {
      nome,
      capacidade: integerValue(values, "capacidade", "Capacidade", 1),
      tipoSala: tipoSala as RoomWriteData["tipoSala"],
      status: integerValue(values, "status", "Status"),
    };

    if (id === null) await createAdminRoom(data);
    else await updateAdminRoom(id, data);
    refreshAdminPages();
    return { ok: true };
  } catch (error) {
    return errorResult(error);
  }
}

export async function saveSession(
  id: number | null,
  values: FormValues,
): Promise<ActionResult> {
  try {
    validId(id);
    const data: SessionWriteData = {
      filmeId: integerValue(values, "filmeId", "Filme", 1),
      salaId: integerValue(values, "salaId", "Sala", 1),
      dataHoraInicio: isoDateValue(
        values,
        "dataHoraInicio",
        "Horário de início",
      ),
      dataHoraFim: isoDateValue(values, "dataHoraFim", "Horário de término"),
      status: integerValue(values, "status", "Status"),
    };

    if (new Date(data.dataHoraFim) <= new Date(data.dataHoraInicio)) {
      throw new Error("O término da sessão deve ser posterior ao início.");
    }

    if (id === null) await createAdminSession(data);
    else await updateAdminSession(id, data);
    refreshAdminPages();
    return { ok: true };
  } catch (error) {
    return errorResult(error);
  }
}

export async function removeAdminRecord(
  entity: "filmes" | "salas" | "sessoes",
  id: number,
): Promise<ActionResult> {
  try {
    validId(id);
    if (entity === "filmes") await deleteAdminFilm(id);
    else if (entity === "salas") await deleteAdminRoom(id);
    else await deleteAdminSession(id);

    refreshAdminPages();
    return { ok: true };
  } catch (error) {
    return errorResult(error);
  }
}
