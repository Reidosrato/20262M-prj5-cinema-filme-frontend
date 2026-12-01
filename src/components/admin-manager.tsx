"use client";

import {
  CalendarClock,
  DoorOpen,
  Film,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type FormEvent } from "react";
import {
  removeAdminRecord,
  saveFilm,
  saveRoom,
  saveSession,
} from "@/app/admin/actions";
import { ApiRetryButton } from "@/components/api-retry-button";
import type {
  AdminFilm,
  AdminRoom,
  AdminSession,
} from "@/lib/cinema-api";

type Entity = "filmes" | "salas" | "sessoes";
type AdminRecord = AdminFilm | AdminRoom | AdminSession;
type FormValues = Record<string, string>;

type AdminManagerProps = {
  entity: Entity;
  initialRecords: AdminRecord[];
  initialError: string | null;
  films?: AdminFilm[];
  rooms?: AdminRoom[];
  dependencyErrors?: string[];
};

const entityConfig: Record<
  Entity,
  { singular: string; plural: string; description: string }
> = {
  filmes: {
    singular: "filme",
    plural: "Filmes",
    description: "Cadastre e mantenha os dados dos filmes do catálogo.",
  },
  salas: {
    singular: "sala",
    plural: "Salas",
    description: "Gerencie capacidade, tipo e status das salas.",
  },
  sessoes: {
    singular: "sessão",
    plural: "Sessões",
    description: "Organize horários de exibição, filmes e salas.",
  },
};

function statusOptions(records: AdminRecord[]) {
  return [
    ...new Set(
      records.map((record) => String(record.status)),
    ),
  ].sort((a, b) => Number(a) - Number(b));
}

function dateInputValue(value?: string | null) {
  if (!value) return "";
  const isoDate = value.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (isoDate) return isoDate;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function localDateTimeValue(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Data inválida"
    : date.toLocaleDateString("pt-BR");
}

function formatTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "--:--"
    : date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function sessionDateValue(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function suggestedEnd(start: string, duration: number | undefined) {
  if (!start || !duration) return "";
  const startDate = new Date(start);
  if (Number.isNaN(startDate.getTime())) return "";
  startDate.setMinutes(startDate.getMinutes() + duration);
  return localDateTimeValue(startDate.toISOString());
}

function readFormValues(form: HTMLFormElement): FormValues {
  const values: FormValues = {};
  for (const [key, value] of new FormData(form).entries()) {
    if (typeof value === "string") values[key] = value;
  }
  return values;
}

function localInputToIso(value: string) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) {
    throw new Error("Informe uma data e horário válidos.");
  }
  return date.toISOString();
}

function dateInputToIso(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("Informe uma data de lançamento válida.");
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error("Informe uma data de lançamento válida.");
  }
  return date.toISOString();
}

export function AdminManager({
  entity,
  initialRecords,
  initialError,
  films = [],
  rooms = [],
  dependencyErrors = [],
}: AdminManagerProps) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormValues>({});
  const [manualEndTime, setManualEndTime] = useState(false);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [search, setSearch] = useState("");
  const [genreFilter, setGenreFilter] = useState("");
  const [classificationFilter, setClassificationFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [filmFilter, setFilmFilter] = useState("");
  const [roomFilter, setRoomFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const config = entityConfig[entity];
  const records = initialRecords;
  const filmsOnly = useMemo(
    () => records.filter((record): record is AdminFilm => "idFilme" in record),
    [records],
  );
  const roomsOnly = useMemo(
    () => records.filter((record): record is AdminRoom => "idSala" in record),
    [records],
  );
  const sessionsOnly = useMemo(
    () => records.filter((record): record is AdminSession => "idSessao" in record),
    [records],
  );

  const filteredFilms = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("pt-BR");
    return filmsOnly.filter(
      (record) =>
        (!query || record.titulo.toLocaleLowerCase("pt-BR").includes(query)) &&
        (!genreFilter || record.genero === genreFilter) &&
        (!classificationFilter || record.classificacao === classificationFilter) &&
        (!statusFilter || String(record.status) === statusFilter),
    );
  }, [classificationFilter, filmsOnly, genreFilter, search, statusFilter]);

  const filteredRooms = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("pt-BR");
    return roomsOnly.filter(
      (record) =>
        (!query || record.nome.toLocaleLowerCase("pt-BR").includes(query)) &&
        (!typeFilter || record.tipoSala === typeFilter) &&
        (!statusFilter || String(record.status) === statusFilter),
    );
  }, [roomsOnly, search, statusFilter, typeFilter]);

  const filteredSessions = useMemo(() => {
    return sessionsOnly.filter(
      (record) =>
        (!filmFilter || String(record.filmeId) === filmFilter) &&
        (!roomFilter || String(record.salaId) === roomFilter) &&
        (!dateFilter || sessionDateValue(record.dataHoraInicio) === dateFilter) &&
        (!statusFilter || String(record.status) === statusFilter),
    );
  }, [dateFilter, filmFilter, roomFilter, sessionsOnly, statusFilter]);

  function setField(name: string, value: string) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  function openCreateForm() {
    setEditingId(null);
    setManualEndTime(false);
    const currentStatus = records.length > 0 ? String(records[0].status) : "";
    setForm(
      entity === "filmes"
        ? { dataLancamento: "", status: currentStatus }
        : entity === "salas"
          ? { tipoSala: "2D", status: currentStatus }
          : { status: currentStatus },
    );
    setNotice(null);
    setFormOpen(true);
  }

  function openEditForm(record: AdminRecord) {
    setEditingId(
      entity === "filmes"
        ? (record as AdminFilm).idFilme
        : entity === "salas"
          ? (record as AdminRoom).idSala
          : (record as AdminSession).idSessao,
    );
    setManualEndTime(entity === "sessoes");

    if (entity === "filmes") {
      const film = record as AdminFilm;
      setForm({
        titulo: film.titulo,
        sinopse: film.sinopse ?? "",
        classificacao: film.classificacao,
        duracaoMinutos: String(film.duracaoMinutos),
        genero: film.genero,
        idioma: film.idioma,
        dataLancamento: dateInputValue(film.dataLancamento),
        trailer: film.trailer ?? "",
        status: String(film.status),
      });
    } else if (entity === "salas") {
      const room = record as AdminRoom;
      setForm({
        nome: room.nome,
        capacidade: String(room.capacidade),
        tipoSala: room.tipoSala,
        status: String(room.status),
      });
    } else {
      const session = record as AdminSession;
      setForm({
        filmeId: String(session.filmeId),
        salaId: String(session.salaId),
        dataHoraInicio: localDateTimeValue(session.dataHoraInicio),
        dataHoraFim: localDateTimeValue(session.dataHoraFim),
        status: String(session.status),
      });
    }

    setNotice(null);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setForm({});
    setManualEndTime(false);
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setNotice(null);

    try {
      const values = readFormValues(event.currentTarget);
      let result;
      if (entity === "filmes") {
        values.dataLancamento = dateInputToIso(values.dataLancamento);
        result = await saveFilm(editingId, values);
      } else if (entity === "salas") {
        result = await saveRoom(editingId, values);
      } else {
        values.dataHoraInicio = localInputToIso(values.dataHoraInicio);
        values.dataHoraFim = localInputToIso(values.dataHoraFim);
        result = await saveSession(editingId, values);
      }

      if (!result.ok) {
        setNotice({ kind: "error", text: result.message });
        return;
      }

      setNotice({
        kind: "success",
        text:
          editingId === null
            ? "Cadastro concluído com sucesso."
            : "Alterações salvas com sucesso.",
      });
      closeForm();
      startRefresh(() => router.refresh());
    } catch (error) {
      setNotice({
        kind: "error",
        text:
          error instanceof Error
            ? error.message
            : "Não foi possível concluir a operação.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteRecord(id: number, label: string) {
    if (!window.confirm(`Deseja realmente excluir ${label}? Esta ação não pode ser desfeita.`)) {
      return;
    }
    setIsDeleting(id);
    setNotice(null);
    try {
      const result = await removeAdminRecord(entity, id);
      if (!result.ok) {
        setNotice({ kind: "error", text: result.message });
        return;
      }
      setNotice({ kind: "success", text: "Registro excluído com sucesso." });
      startRefresh(() => router.refresh());
    } catch (error) {
      setNotice({
        kind: "error",
        text:
          error instanceof Error
            ? error.message
            : "Não foi possível excluir o registro.",
      });
    } finally {
      setIsDeleting(null);
    }
  }

  function updateSessionFilm(value: string) {
    const selectedFilm = films.find((film) => String(film.idFilme) === value);
    setForm((current) => ({
      ...current,
      filmeId: value,
      ...(current.dataHoraInicio
        ? {
            dataHoraFim: suggestedEnd(
              current.dataHoraInicio,
              selectedFilm?.duracaoMinutos,
            ),
          }
        : {}),
    }));
    setManualEndTime(false);
  }

  function updateSessionStart(value: string) {
    const selectedFilm = films.find(
      (film) => String(film.idFilme) === form.filmeId,
    );
    setForm((current) => ({
      ...current,
      dataHoraInicio: value,
      ...(!manualEndTime
        ? {
            dataHoraFim: suggestedEnd(value, selectedFilm?.duracaoMinutos),
          }
        : {}),
    }));
  }

  const availableStatuses = statusOptions(records);

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">Administração</p>
          <h1>{config.plural}</h1>
          <p>{config.description}</p>
        </div>
        <button className="admin-primary-button" onClick={openCreateForm} type="button">
          <Plus aria-hidden="true" size={17} />
          Adicionar {config.singular}
        </button>
      </div>

      {notice && (
        <div
          className={`admin-notice ${notice.kind === "error" ? "is-error" : "is-success"}`}
          role={notice.kind === "error" ? "alert" : "status"}
        >
          {notice.text}
        </div>
      )}
      {initialError && (
        <div className="admin-notice is-error" role="alert">
          <span>{initialError}</span>
          <button
            aria-label="Tentar carregar novamente"
            className="admin-icon-button"
            disabled={isRefreshing}
            onClick={() => startRefresh(() => router.refresh())}
            type="button"
          >
            {isRefreshing ? <LoaderCircle className="spin" size={17} /> : <RefreshCw size={17} />}
          </button>
        </div>
      )}
      {dependencyErrors.length > 0 && (
        <div className="admin-notice is-error" role="alert">
          <span>{dependencyErrors.join(" ")}</span>
          <ApiRetryButton />
        </div>
      )}

      {formOpen && (
        <section aria-labelledby="admin-form-title" className="admin-form-panel">
          <div className="admin-form-heading">
            <div>
              <p className="eyebrow">{editingId === null ? "Novo registro" : `Editando ID ${editingId}`}</p>
              <h2 id="admin-form-title">
                {editingId === null ? "Cadastrar" : "Editar"} {config.singular}
              </h2>
            </div>
            <button
              aria-label="Fechar formulário"
              className="admin-icon-button"
              onClick={closeForm}
              type="button"
            >
              ×
            </button>
          </div>
          <form className="admin-form-grid" key={`${entity}-${editingId ?? "novo"}`} onSubmit={submitForm}>
            {entity === "filmes" && (
              <>
                <label className="admin-field">
                  <span>Título *</span>
                  <input autoComplete="off" name="titulo" required value={form.titulo ?? ""} onChange={(event) => setField("titulo", event.target.value)} />
                </label>
                <label className="admin-field admin-field-wide">
                  <span>Sinopse</span>
                  <textarea name="sinopse" rows={3} value={form.sinopse ?? ""} onChange={(event) => setField("sinopse", event.target.value)} />
                </label>
                <label className="admin-field">
                  <span>Classificação *</span>
                  <input name="classificacao" required value={form.classificacao ?? ""} onChange={(event) => setField("classificacao", event.target.value)} />
                </label>
                <label className="admin-field">
                  <span>Duração (minutos) *</span>
                  <input min="1" name="duracaoMinutos" required step="1" type="number" value={form.duracaoMinutos ?? ""} onChange={(event) => setField("duracaoMinutos", event.target.value)} />
                </label>
                <label className="admin-field">
                  <span>Gênero *</span>
                  <input name="genero" required value={form.genero ?? ""} onChange={(event) => setField("genero", event.target.value)} />
                </label>
                <label className="admin-field">
                  <span>Idioma *</span>
                  <input name="idioma" required value={form.idioma ?? ""} onChange={(event) => setField("idioma", event.target.value)} />
                </label>
                <label className="admin-field">
                  <span>Data de lançamento *</span>
                  <input name="dataLancamento" required type="date" value={form.dataLancamento ?? ""} onChange={(event) => setField("dataLancamento", event.target.value)} />
                </label>
                <label className="admin-field">
                  <span>Trailer (URL)</span>
                  <input name="trailer" value={form.trailer ?? ""} onChange={(event) => setField("trailer", event.target.value)} />
                </label>
                <label className="admin-field">
                  <span>Status (número) *</span>
                  <input name="status" required step="1" type="number" value={form.status ?? ""} onChange={(event) => setField("status", event.target.value)} />
                </label>
              </>
            )}

            {entity === "salas" && (
              <>
                <label className="admin-field admin-field-wide">
                  <span>Nome *</span>
                  <input maxLength={150} name="nome" required value={form.nome ?? ""} onChange={(event) => setField("nome", event.target.value)} />
                </label>
                <label className="admin-field">
                  <span>Capacidade *</span>
                  <input min="1" name="capacidade" required step="1" type="number" value={form.capacidade ?? ""} onChange={(event) => setField("capacidade", event.target.value)} />
                </label>
                <label className="admin-field">
                  <span>Tipo de sala *</span>
                  <select name="tipoSala" required value={form.tipoSala ?? ""} onChange={(event) => setField("tipoSala", event.target.value)}>
                    <option value="">Selecione</option>
                    <option value="2D">2D</option>
                    <option value="3D">3D</option>
                    <option value="IMAX">IMAX</option>
                  </select>
                </label>
                <label className="admin-field">
                  <span>Status (número) *</span>
                  <input name="status" required step="1" type="number" value={form.status ?? ""} onChange={(event) => setField("status", event.target.value)} />
                </label>
              </>
            )}

            {entity === "sessoes" && (
              <>
                <label className="admin-field">
                  <span>Filme *</span>
                  <select
                    name="filmeId"
                    required
                    value={form.filmeId ?? ""}
                    onChange={(event) => updateSessionFilm(event.target.value)}
                  >
                    <option value="">Selecione um filme</option>
                    {films.map((film) => (
                      <option key={film.idFilme} value={film.idFilme}>
                        {film.titulo}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="admin-field">
                  <span>Sala *</span>
                  <select name="salaId" required value={form.salaId ?? ""} onChange={(event) => setField("salaId", event.target.value)}>
                    <option value="">Selecione uma sala</option>
                    {rooms.map((room) => (
                      <option key={room.idSala} value={room.idSala}>
                        {room.nome} — {room.tipoSala}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="admin-field">
                  <span>Data e horário de início *</span>
                  <input
                    name="dataHoraInicio"
                    required
                    type="datetime-local"
                    value={form.dataHoraInicio ?? ""}
                    onChange={(event) => updateSessionStart(event.target.value)}
                  />
                </label>
                <label className="admin-field">
                  <span>Data e horário de término *</span>
                  <input
                    name="dataHoraFim"
                    required
                    type="datetime-local"
                    value={form.dataHoraFim ?? ""}
                    onChange={(event) => {
                      setManualEndTime(true);
                      setField("dataHoraFim", event.target.value);
                    }}
                  />
                </label>
                <label className="admin-field">
                  <span>Status (número) *</span>
                  <input name="status" required step="1" type="number" value={form.status ?? ""} onChange={(event) => setField("status", event.target.value)} />
                </label>
                {films.length === 0 && (
                  <p className="admin-form-hint admin-field-wide">
                    Cadastre ou carregue um filme antes de criar uma sessão.
                  </p>
                )}
                {rooms.length === 0 && (
                  <p className="admin-form-hint admin-field-wide">
                    Cadastre ou carregue uma sala antes de criar uma sessão.
                  </p>
                )}
              </>
            )}

            <div className="admin-form-actions admin-field-wide">
              <button className="admin-secondary-button" onClick={closeForm} type="button">
                Cancelar
              </button>
              <button
                className="admin-primary-button"
                disabled={isSaving || (entity === "sessoes" && (films.length === 0 || rooms.length === 0))}
                type="submit"
              >
                {isSaving && <LoaderCircle aria-hidden="true" className="spin" size={16} />}
                {isSaving ? "Salvando..." : editingId === null ? "Cadastrar" : "Salvar alterações"}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="admin-toolbar">
        {entity !== "sessoes" ? (
          <label className="admin-search">
            <Search aria-hidden="true" size={17} />
            <span className="sr-only">Pesquisar {config.plural.toLocaleLowerCase("pt-BR")}</span>
            <input
              onChange={(event) => setSearch(event.target.value)}
              placeholder={entity === "filmes" ? "Pesquisar por título..." : "Pesquisar por nome..."}
              type="search"
              value={search}
            />
          </label>
        ) : (
          <label className="admin-filter">
            <span>Filme</span>
            <select onChange={(event) => setFilmFilter(event.target.value)} value={filmFilter}>
              <option value="">Todos</option>
              {films.map((film) => <option key={film.idFilme} value={film.idFilme}>{film.titulo}</option>)}
            </select>
          </label>
        )}

        {entity === "filmes" && (
          <>
            <label className="admin-filter">
              <span>Gênero</span>
              <select onChange={(event) => setGenreFilter(event.target.value)} value={genreFilter}>
                <option value="">Todos</option>
                {[...new Set(filmsOnly.map((record) => record.genero))].sort().map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="admin-filter">
              <span>Classificação</span>
              <select onChange={(event) => setClassificationFilter(event.target.value)} value={classificationFilter}>
                <option value="">Todas</option>
                {[...new Set(filmsOnly.map((record) => record.classificacao))].sort().map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
          </>
        )}
        {entity === "salas" && (
          <label className="admin-filter">
            <span>Tipo</span>
            <select onChange={(event) => setTypeFilter(event.target.value)} value={typeFilter}>
              <option value="">Todos</option>
              <option value="2D">2D</option>
              <option value="3D">3D</option>
              <option value="IMAX">IMAX</option>
            </select>
          </label>
        )}
        {entity === "sessoes" && (
          <>
            <label className="admin-filter">
              <span>Sala</span>
              <select onChange={(event) => setRoomFilter(event.target.value)} value={roomFilter}>
                <option value="">Todas</option>
                {rooms.map((room) => <option key={room.idSala} value={room.idSala}>{room.nome}</option>)}
              </select>
            </label>
            <label className="admin-filter">
              <span>Data</span>
              <input onChange={(event) => setDateFilter(event.target.value)} type="date" value={dateFilter} />
            </label>
          </>
        )}
        <label className="admin-filter">
          <span>Status</span>
          <select onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
            <option value="">Todos</option>
            {availableStatuses.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        {isRefreshing && (
          <span className="admin-refreshing" role="status">
            <LoaderCircle aria-hidden="true" className="spin" size={15} />
            Atualizando...
          </span>
        )}
      </div>

      {initialError ? (
        <div className="admin-empty-state">
          <RefreshCw aria-hidden="true" size={26} />
          <h2>Não foi possível carregar os registros</h2>
          <p>A lista será atualizada quando a API estiver disponível.</p>
        </div>
      ) : entity === "filmes" ? (
        filteredFilms.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th><th>Título</th><th>Gênero</th><th>Classificação</th>
                  <th>Duração</th><th>Idioma</th><th>Lançamento</th><th>Status</th><th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredFilms.map((record) => (
                  <tr key={record.idFilme}>
                    <td>{record.idFilme}</td><td className="admin-cell-strong">{record.titulo}</td>
                    <td>{record.genero}</td><td>{record.classificacao}</td>
                    <td>{record.duracaoMinutos} min</td><td>{record.idioma}</td>
                    <td>{formatDate(record.dataLancamento)}</td><td>{record.status}</td>
                    <td><RecordActions deleting={isDeleting === record.idFilme} onEdit={() => openEditForm(record)} onDelete={() => deleteRecord(record.idFilme, `o filme “${record.titulo}”`)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState entity="filmes" filtered={Boolean(search || genreFilter || classificationFilter || statusFilter)} />
      ) : entity === "salas" ? (
        filteredRooms.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>ID</th><th>Nome</th><th>Capacidade</th><th>Tipo de sala</th><th>Status</th><th>Ações</th></tr></thead>
              <tbody>
                {filteredRooms.map((record) => (
                  <tr key={record.idSala}>
                    <td>{record.idSala}</td><td className="admin-cell-strong">{record.nome}</td>
                    <td>{record.capacidade}</td><td>{record.tipoSala}</td><td>{record.status}</td>
                    <td><RecordActions deleting={isDeleting === record.idSala} onEdit={() => openEditForm(record)} onDelete={() => deleteRecord(record.idSala, `a sala “${record.nome}”`)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState entity="salas" filtered={Boolean(search || typeFilter || statusFilter)} />
      ) : filteredSessions.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>ID</th><th>Filme</th><th>Sala</th><th>Tipo</th><th>Data</th><th>Início</th><th>Término</th><th>Status</th><th>Ações</th></tr></thead>
            <tbody>
              {filteredSessions.map((record) => (
                <tr key={record.idSessao}>
                  <td>{record.idSessao}</td><td className="admin-cell-strong">{record.filme?.titulo ?? `Filme ${record.filmeId}`}</td>
                  <td>{record.sala?.nome ?? `Sala ${record.salaId}`}</td><td>{record.sala?.tipoSala ?? "—"}</td>
                  <td>{formatDate(record.dataHoraInicio)}</td><td>{formatTime(record.dataHoraInicio)}</td>
                  <td>{formatTime(record.dataHoraFim)}</td><td>{record.status}</td>
                  <td><RecordActions deleting={isDeleting === record.idSessao} onEdit={() => openEditForm(record)} onDelete={() => deleteRecord(record.idSessao, `a sessão ${record.idSessao}`)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <EmptyState entity="sessoes" filtered={Boolean(filmFilter || roomFilter || dateFilter || statusFilter)} />
      }
      {!initialError && (
        <p className="admin-record-count">
          {entity === "filmes"
            ? `${filteredFilms.length} de ${filmsOnly.length}`
            : entity === "salas"
              ? `${filteredRooms.length} de ${roomsOnly.length}`
              : `${filteredSessions.length} de ${sessionsOnly.length}`}{" "}
          registros
        </p>
      )}
    </section>
  );
}

function RecordActions({
  deleting,
  onEdit,
  onDelete,
}: {
  deleting: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="admin-row-actions">
      <button aria-label="Editar registro" className="admin-icon-button" onClick={onEdit} type="button">
        <Pencil aria-hidden="true" size={16} />
      </button>
      <button aria-label="Excluir registro" className="admin-icon-button danger" disabled={deleting} onClick={onDelete} type="button">
        {deleting ? <LoaderCircle aria-hidden="true" className="spin" size={16} /> : <Trash2 aria-hidden="true" size={16} />}
      </button>
    </div>
  );
}

function EmptyState({ entity, filtered }: { entity: Entity; filtered: boolean }) {
  const Icon = entity === "filmes" ? Film : entity === "salas" ? DoorOpen : CalendarClock;
  return (
    <div className="admin-empty-state">
      <Icon aria-hidden="true" size={28} />
      <h2>{filtered ? "Nenhum registro corresponde aos filtros" : `Ainda não há ${entityConfig[entity].plural.toLocaleLowerCase("pt-BR")}`}</h2>
      <p>
        {filtered
          ? "Altere a pesquisa ou os filtros e tente novamente."
          : `Use “Adicionar ${entityConfig[entity].singular}” para cadastrar o primeiro registro.`}
      </p>
    </div>
  );
}
