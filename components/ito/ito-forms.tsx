import {
  closeItoInspectionAction,
  closeItoDeviationAction,
  closeItoQualityRecordAction,
  createItoDeviationActionItemAction,
  createItoInspectionActionItemAction,
  createItoDeviationAction,
  createItoInspectionAction,
  createItoQualityActionAction,
  createItoQualityRecordAction,
  createItoValidatedProgressAction,
  reassignItoInspectionAction,
  updateItoDeviationStatusAction,
  updateItoQualityStatusAction,
} from "@/app/actions/ito";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  ITO_DEVIATION_IMPACT_TYPES,
  ITO_DEVIATION_ACTION_STATUSES,
  ITO_DEVIATION_FINAL_RESULTS,
  ITO_DEVIATION_STATUSES,
  ITO_DISCIPLINES,
  ITO_INSPECTION_ACTION_STATUSES,
  ITO_INSPECTION_FINAL_RESULTS,
  ITO_INSPECTION_PRIORITIES,
  ITO_INSPECTION_RESULTS,
  ITO_INSPECTION_STATUSES,
  ITO_QUALITY_RESULTS,
  ITO_QUALITY_ACTION_STATUSES,
  ITO_QUALITY_FINAL_RESULTS,
  ITO_QUALITY_RECORD_TYPES,
  ITO_QUALITY_STATUSES,
} from "@/lib/ito/constants";

type ItoFormProps = {
  projectId: string;
  serviceId?: string;
};

type InspectionLifecycleFormProps = ItoFormProps & {
  inspectionId: string;
};

type QualityLifecycleFormProps = ItoFormProps & {
  qualityRecordId: string;
};

type DeviationLifecycleFormProps = ItoFormProps & {
  deviationId: string;
};

type ProjectUserOption = {
  id: string;
  label: string;
};

type InspectionReassignFormProps = InspectionLifecycleFormProps & {
  currentResponsible?: string | null;
  users: ProjectUserOption[];
};

function HiddenContext({ projectId, serviceId }: ItoFormProps) {
  return (
    <>
      <input name="projectId" type="hidden" value={projectId} />
      {serviceId ? <input name="serviceId" type="hidden" value={serviceId} /> : null}
    </>
  );
}

function HiddenInspectionContext({
  inspectionId,
  projectId,
  serviceId,
}: InspectionLifecycleFormProps) {
  return (
    <>
      <HiddenContext projectId={projectId} serviceId={serviceId} />
      <input name="inspectionId" type="hidden" value={inspectionId} />
    </>
  );
}

function HiddenQualityContext({
  projectId,
  qualityRecordId,
  serviceId,
}: QualityLifecycleFormProps) {
  return (
    <>
      <HiddenContext projectId={projectId} serviceId={serviceId} />
      <input name="qualityRecordId" type="hidden" value={qualityRecordId} />
    </>
  );
}

function HiddenDeviationContext({
  deviationId,
  projectId,
  serviceId,
}: DeviationLifecycleFormProps) {
  return (
    <>
      <HiddenContext projectId={projectId} serviceId={serviceId} />
      <input name="deviationId" type="hidden" value={deviationId} />
    </>
  );
}

function FormShell({
  children,
  title,
  description,
}: {
  children: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-lg border border-slate-300/90 bg-slate-100/80 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_14px_34px_rgba(15,23,42,0.07)]">
      <div className="mb-5 border-b border-slate-300 pb-4">
        <h3 className="text-lg font-semibold text-slate-950">{title}</h3>
        <p className="mt-1 text-sm font-medium text-slate-600">{description}</p>
      </div>
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h4 className="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-blue-900">
      {children}
    </h4>
  );
}

export function ItoInspectionForm({ projectId, serviceId }: ItoFormProps) {
  return (
    <form action={createItoInspectionAction}>
      <HiddenContext projectId={projectId} serviceId={serviceId} />
      <FormShell
        description="Registra inspecciones técnicas reales en terreno."
        title="Nueva inspección ITO"
      >
        <div className="space-y-5">
          <section>
            <SectionTitle>Información General</SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              <FieldGroup className="space-y-2">
                <Label htmlFor="inspectionDate">Fecha</Label>
                <Input id="inspectionDate" name="inspectionDate" required type="date" />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="discipline">Disciplina</Label>
                <Select id="discipline" name="discipline" required>
                  {ITO_DISCIPLINES.map((discipline) => (
                    <option key={discipline} value={discipline}>
                      {discipline}
                    </option>
                  ))}
                </Select>
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="workFront">Frente de trabajo</Label>
                <Input id="workFront" name="workFront" required />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="area">Área</Label>
                <Input id="area" name="area" required />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="contractor">Contratista</Label>
                <Input id="contractor" name="contractor" required />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="inspectorName">Inspector responsable</Label>
                <Input id="inspectorName" name="inspectorName" required />
              </FieldGroup>
            </div>
          </section>

          <section>
            <SectionTitle>Actividad inspeccionada</SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              <FieldGroup className="space-y-2">
                <Label htmlFor="inspectedActivity">Actividad</Label>
                <Input id="inspectedActivity" name="inspectedActivity" required />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="technicalReference">Referencia técnica</Label>
                <Input id="technicalReference" name="technicalReference" />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="referenceDocument">Plano / documento referencia</Label>
                <Input id="referenceDocument" name="referenceDocument" />
              </FieldGroup>
              <FieldGroup className="space-y-2 md:col-span-2">
                <Label htmlFor="activityDescription">Descripción</Label>
                <Textarea id="activityDescription" name="activityDescription" />
              </FieldGroup>
            </div>
          </section>

          <section>
            <SectionTitle>Resultado inspección</SectionTitle>
            <FieldGroup className="space-y-2">
              <Label htmlFor="result">Resultado</Label>
              <Select id="result" name="result" required>
                {ITO_INSPECTION_RESULTS.map((result) => (
                  <option key={result} value={result}>
                    {result}
                  </option>
                ))}
              </Select>
            </FieldGroup>
          </section>

          <section>
            <SectionTitle>Hallazgos</SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              <FieldGroup className="space-y-2">
                <Label htmlFor="observations">Observaciones técnicas</Label>
                <Textarea id="observations" name="observations" />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="risksDetected">Riesgos detectados</Label>
                <Textarea id="risksDetected" name="risksDetected" />
              </FieldGroup>
              <FieldGroup className="space-y-2 md:col-span-2">
                <Label htmlFor="technicalRecommendation">Recomendación técnica</Label>
                <Textarea id="technicalRecommendation" name="technicalRecommendation" />
              </FieldGroup>
            </div>
          </section>

          <section>
            <SectionTitle>Gestión</SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              <FieldGroup className="space-y-2">
                <Label htmlFor="priority">Prioridad</Label>
                <Select id="priority" name="priority" required>
                  {ITO_INSPECTION_PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </Select>
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="responsibleName">Responsable</Label>
                <Input id="responsibleName" name="responsibleName" required />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="commitmentDate">Fecha compromiso</Label>
                <Input id="commitmentDate" name="commitmentDate" type="date" />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="status">Estado</Label>
                <Select id="status" name="status" required>
                  {ITO_INSPECTION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </Select>
              </FieldGroup>
            </div>
          </section>
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit">Crear inspección ITO</Button>
        </div>
      </FormShell>
    </form>
  );
}

export function ItoQualityRecordForm({ projectId, serviceId }: ItoFormProps) {
  return (
    <form action={createItoQualityRecordAction}>
      <HiddenContext projectId={projectId} serviceId={serviceId} />
      <FormShell
        description="Control de protocolos, PIE, HP/WP, PNC y NC."
        title="Nuevo registro QC / Calidad"
      >
        <div className="space-y-5">
          <section>
            <SectionTitle>Identificación QC</SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              <FieldGroup className="space-y-2">
                <Label htmlFor="recordType">Tipo de registro</Label>
                <Select id="recordType" name="recordType" required>
                  {ITO_QUALITY_RECORD_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </Select>
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="referenceCode">Código / referencia</Label>
                <Input id="referenceCode" name="referenceCode" required />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="contractor">Contratista</Label>
                <Input id="contractor" name="contractor" required />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="discipline">Disciplina</Label>
                <Select id="discipline" name="discipline" required>
                  {ITO_DISCIPLINES.map((discipline) => (
                    <option key={discipline} value={discipline}>
                      {discipline}
                    </option>
                  ))}
                </Select>
              </FieldGroup>
            </div>
          </section>

          <section>
            <SectionTitle>Actividad controlada</SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              <FieldGroup className="space-y-2">
                <Label htmlFor="activity">Actividad</Label>
                <Input id="activity" name="activity" required />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="workFront">Frente de trabajo</Label>
                <Input id="workFront" name="workFront" required />
              </FieldGroup>
            </div>
          </section>

          <section>
            <SectionTitle>Resultado y estado</SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              <FieldGroup className="space-y-2">
                <Label htmlFor="result">Resultado</Label>
                <Select id="result" name="result" required>
                  {ITO_QUALITY_RESULTS.map((result) => (
                    <option key={result} value={result}>
                      {result}
                    </option>
                  ))}
                </Select>
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="status">Estado</Label>
                <Select id="status" name="status" required>
                  {ITO_QUALITY_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </Select>
              </FieldGroup>
            </div>
          </section>

          <section>
            <SectionTitle>Gestión</SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              <FieldGroup className="space-y-2">
                <Label htmlFor="responsibleName">Responsable</Label>
                <Input id="responsibleName" name="responsibleName" required />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="commitmentDate">Fecha compromiso</Label>
                <Input id="commitmentDate" name="commitmentDate" type="date" />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="observations">Observaciones</Label>
                <Textarea id="observations" name="observations" />
              </FieldGroup>
              <FieldGroup className="space-y-2">
                <Label htmlFor="technicalRecommendation">Recomendación técnica</Label>
                <Textarea id="technicalRecommendation" name="technicalRecommendation" />
              </FieldGroup>
            </div>
          </section>
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit">Crear registro QC</Button>
        </div>
      </FormShell>
    </form>
  );
}

export function ItoInspectionActionForm({
  inspectionId,
  projectId,
  serviceId,
}: InspectionLifecycleFormProps) {
  return (
    <form action={createItoInspectionActionItemAction}>
      <HiddenInspectionContext
        inspectionId={inspectionId}
        projectId={projectId}
        serviceId={serviceId}
      />
      <FormShell
        description="Agrega una acción de seguimiento asociada a la inspección."
        title="Nueva acción de seguimiento"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <FieldGroup className="space-y-2 md:col-span-2">
            <Label htmlFor="actionDescription">Descripción de la acción</Label>
            <Textarea id="actionDescription" name="actionDescription" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="responsibleName">Responsable</Label>
            <Input id="responsibleName" name="responsibleName" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="commitmentDate">Fecha compromiso</Label>
            <Input id="commitmentDate" name="commitmentDate" type="date" />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="status">Estado de acción</Label>
            <Select id="status" name="status" required>
              {ITO_INSPECTION_ACTION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup className="space-y-2 md:col-span-2">
            <Label htmlFor="progressComment">Comentario de avance</Label>
            <Textarea id="progressComment" name="progressComment" />
          </FieldGroup>
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit">Agregar acción</Button>
        </div>
      </FormShell>
    </form>
  );
}

export function ItoInspectionReassignForm({
  currentResponsible,
  inspectionId,
  projectId,
  serviceId,
  users,
}: InspectionReassignFormProps) {
  return (
    <form action={reassignItoInspectionAction}>
      <HiddenInspectionContext
        inspectionId={inspectionId}
        projectId={projectId}
        serviceId={serviceId}
      />
      <FormShell
        description="Actualiza responsable operativo y usuario asignado."
        title="Reasignar responsable"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <FieldGroup className="space-y-2">
            <Label htmlFor="responsibleName">Responsable</Label>
            <Input
              defaultValue={currentResponsible ?? ""}
              id="responsibleName"
              name="responsibleName"
              required
            />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="assignedTo">Usuario asignado</Label>
            <Select id="assignedTo" name="assignedTo">
              <option value="">Sin usuario asignado</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.label}
                </option>
              ))}
            </Select>
          </FieldGroup>
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit">Reasignar</Button>
        </div>
      </FormShell>
    </form>
  );
}

export function ItoInspectionClosureForm({
  inspectionId,
  projectId,
  serviceId,
}: InspectionLifecycleFormProps) {
  return (
    <form action={closeItoInspectionAction}>
      <HiddenInspectionContext
        inspectionId={inspectionId}
        projectId={projectId}
        serviceId={serviceId}
      />
      <FormShell
        description="Completa los campos obligatorios para cerrar la inspección."
        title="Cerrar inspección"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <FieldGroup className="space-y-2 md:col-span-2">
            <Label htmlFor="closureComment">Comentario de cierre</Label>
            <Textarea id="closureComment" name="closureComment" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="finalResult">Resultado final</Label>
            <Select id="finalResult" name="finalResult" required>
              {ITO_INSPECTION_FINAL_RESULTS.map((result) => (
                <option key={result} value={result}>
                  {result}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="closedByName">Cerrado por</Label>
            <Input id="closedByName" name="closedByName" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="closedAt">Fecha de cierre</Label>
            <Input id="closedAt" name="closedAt" required type="date" />
          </FieldGroup>
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit">Cerrar inspección</Button>
        </div>
      </FormShell>
    </form>
  );
}

function getQualityNextStatuses(status: string) {
  if (status === "Abierto") {
    return ["En revisión"];
  }

  if (status === "En revisión") {
    return ["Aprobado", "Rechazado"];
  }

  if (status === "Rechazado") {
    return ["En revisión"];
  }

  return [];
}

export function ItoQualityActionForm({
  projectId,
  qualityRecordId,
  serviceId,
}: QualityLifecycleFormProps) {
  return (
    <form action={createItoQualityActionAction}>
      <HiddenQualityContext
        projectId={projectId}
        qualityRecordId={qualityRecordId}
        serviceId={serviceId}
      />
      <FormShell
        description="Agrega una acción de seguimiento asociada al registro QC."
        title="Nueva acción QC"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <FieldGroup className="space-y-2 md:col-span-2">
            <Label htmlFor="actionDescription">Descripción acción</Label>
            <Textarea id="actionDescription" name="actionDescription" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="responsible">Responsable</Label>
            <Input id="responsible" name="responsible" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="dueDate">Fecha compromiso</Label>
            <Input id="dueDate" name="dueDate" type="date" />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="status">Estado acción</Label>
            <Select id="status" name="status" required>
              {ITO_QUALITY_ACTION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup className="space-y-2 md:col-span-2">
            <Label htmlFor="progressComment">Comentario de avance</Label>
            <Textarea id="progressComment" name="progressComment" />
          </FieldGroup>
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit">Agregar acción QC</Button>
        </div>
      </FormShell>
    </form>
  );
}

export function ItoQualityStatusForm({
  currentStatus,
  projectId,
  qualityRecordId,
  serviceId,
}: QualityLifecycleFormProps & { currentStatus: string }) {
  const nextStatuses = getQualityNextStatuses(currentStatus);

  if (nextStatuses.length === 0) {
    return null;
  }

  return (
    <form action={updateItoQualityStatusAction}>
      <HiddenQualityContext
        projectId={projectId}
        qualityRecordId={qualityRecordId}
        serviceId={serviceId}
      />
      <FormShell
        description="Actualiza el estado respetando el flujo operacional QC."
        title="Actualizar estado QC"
      >
        <FieldGroup className="space-y-2">
          <Label htmlFor="nextStatus">Nuevo estado</Label>
          <Select id="nextStatus" name="nextStatus" required>
            {nextStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </Select>
        </FieldGroup>
        <div className="mt-5 flex justify-end">
          <Button type="submit">Actualizar estado</Button>
        </div>
      </FormShell>
    </form>
  );
}

export function ItoQualityClosureForm({
  projectId,
  qualityRecordId,
  serviceId,
}: QualityLifecycleFormProps) {
  return (
    <form action={closeItoQualityRecordAction}>
      <HiddenQualityContext
        projectId={projectId}
        qualityRecordId={qualityRecordId}
        serviceId={serviceId}
      />
      <FormShell
        description="Completa los campos obligatorios para cerrar el registro QC."
        title="Cerrar registro QC"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <FieldGroup className="space-y-2">
            <Label htmlFor="finalResult">Resultado final</Label>
            <Select id="finalResult" name="finalResult" required>
              {ITO_QUALITY_FINAL_RESULTS.map((result) => (
                <option key={result} value={result}>
                  {result}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="closedByName">Cerrado por</Label>
            <Input id="closedByName" name="closedByName" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="closedAt">Fecha de cierre</Label>
            <Input id="closedAt" name="closedAt" required type="date" />
          </FieldGroup>
          <FieldGroup className="space-y-2 md:col-span-2">
            <Label htmlFor="closureComment">Comentario de cierre</Label>
            <Textarea id="closureComment" name="closureComment" required />
          </FieldGroup>
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit">Cerrar QC</Button>
        </div>
      </FormShell>
    </form>
  );
}

export function ItoDeviationForm({ projectId, serviceId }: ItoFormProps) {
  return (
    <form action={createItoDeviationAction}>
      <HiddenContext projectId={projectId} serviceId={serviceId} />
      <FormShell
        description="Registra desviaciones técnicas, impacto, causa y acción recomendada."
        title="Nueva desviación técnica"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <FieldGroup className="space-y-2">
            <Label htmlFor="detectedDate">Fecha detección</Label>
            <Input id="detectedDate" name="detectedDate" required type="date" />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="discipline">Disciplina</Label>
            <Select id="discipline" name="discipline" required>
              {ITO_DISCIPLINES.map((discipline) => (
                <option key={discipline} value={discipline}>
                  {discipline}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="workFront">Frente de trabajo</Label>
            <Input id="workFront" name="workFront" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="location">Ubicación</Label>
            <Input id="location" name="location" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="impactType">Tipo impacto</Label>
            <Select id="impactType" name="impactType" required>
              {ITO_DEVIATION_IMPACT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="status">Estado</Label>
            <Select id="status" name="status" required>
              {ITO_DEVIATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="priority">Prioridad</Label>
            <Select id="priority" name="priority" required>
              {ITO_INSPECTION_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup className="space-y-2 md:col-span-2">
            <Label htmlFor="description">Descripción</Label>
            <Textarea id="description" name="description" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="preliminaryCause">Causa preliminar</Label>
            <Textarea id="preliminaryCause" name="preliminaryCause" />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="potentialImpact">Impacto potencial</Label>
            <Textarea id="potentialImpact" name="potentialImpact" />
          </FieldGroup>
          <FieldGroup className="space-y-2 md:col-span-2">
            <Label htmlFor="recommendedAction">Acción recomendada</Label>
            <Textarea id="recommendedAction" name="recommendedAction" />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="responsibleName">Responsable</Label>
            <Input id="responsibleName" name="responsibleName" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="commitmentDate">Fecha compromiso</Label>
            <Input id="commitmentDate" name="commitmentDate" type="date" />
          </FieldGroup>
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit">Crear desviación</Button>
        </div>
      </FormShell>
    </form>
  );
}

function getDeviationNextStatuses(status: string) {
  if (status === "Abierta") {
    return ["En seguimiento"];
  }

  if (status === "En seguimiento") {
    return ["Mitigada"];
  }

  return [];
}

export function ItoDeviationActionForm({
  deviationId,
  projectId,
  serviceId,
}: DeviationLifecycleFormProps) {
  return (
    <form action={createItoDeviationActionItemAction}>
      <HiddenDeviationContext
        deviationId={deviationId}
        projectId={projectId}
        serviceId={serviceId}
      />
      <FormShell
        description="Agrega una acción de seguimiento asociada a la desviación."
        title="Nueva acción de desviación"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <FieldGroup className="space-y-2 md:col-span-2">
            <Label htmlFor="actionDescription">Descripción acción</Label>
            <Textarea id="actionDescription" name="actionDescription" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="responsibleName">Responsable</Label>
            <Input id="responsibleName" name="responsibleName" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="commitmentDate">Fecha compromiso</Label>
            <Input id="commitmentDate" name="commitmentDate" type="date" />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="status">Estado acción</Label>
            <Select id="status" name="status" required>
              {ITO_DEVIATION_ACTION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup className="space-y-2 md:col-span-2">
            <Label htmlFor="progressComment">Comentario de avance</Label>
            <Textarea id="progressComment" name="progressComment" />
          </FieldGroup>
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit">Agregar acción</Button>
        </div>
      </FormShell>
    </form>
  );
}

export function ItoDeviationStatusForm({
  currentStatus,
  deviationId,
  projectId,
  serviceId,
}: DeviationLifecycleFormProps & { currentStatus: string }) {
  const nextStatuses = getDeviationNextStatuses(currentStatus);

  if (nextStatuses.length === 0) {
    return null;
  }

  return (
    <form action={updateItoDeviationStatusAction}>
      <HiddenDeviationContext
        deviationId={deviationId}
        projectId={projectId}
        serviceId={serviceId}
      />
      <FormShell
        description="Actualiza estado y registra comentario operativo."
        title="Actualizar estado"
      >
        <div className="grid gap-4">
          <FieldGroup className="space-y-2">
            <Label htmlFor="nextStatus">Nuevo estado</Label>
            <Select id="nextStatus" name="nextStatus" required>
              {nextStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="statusComment">Comentario</Label>
            <Textarea id="statusComment" name="statusComment" />
          </FieldGroup>
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit">Actualizar estado</Button>
        </div>
      </FormShell>
    </form>
  );
}

export function ItoDeviationClosureForm({
  deviationId,
  projectId,
  serviceId,
}: DeviationLifecycleFormProps) {
  return (
    <form action={closeItoDeviationAction}>
      <HiddenDeviationContext
        deviationId={deviationId}
        projectId={projectId}
        serviceId={serviceId}
      />
      <FormShell
        description="Completa los campos obligatorios para cerrar la desviación."
        title="Cerrar desviación"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <FieldGroup className="space-y-2">
            <Label htmlFor="finalResult">Resultado final</Label>
            <Select id="finalResult" name="finalResult" required>
              {ITO_DEVIATION_FINAL_RESULTS.map((result) => (
                <option key={result} value={result}>
                  {result}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="closedByName">Cerrado por</Label>
            <Input id="closedByName" name="closedByName" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="closedAt">Fecha de cierre</Label>
            <Input id="closedAt" name="closedAt" required type="date" />
          </FieldGroup>
          <FieldGroup className="space-y-2 md:col-span-2">
            <Label htmlFor="closureComment">Comentario de cierre</Label>
            <Textarea id="closureComment" name="closureComment" required />
          </FieldGroup>
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit">Cerrar desviación</Button>
        </div>
      </FormShell>
    </form>
  );
}

export function ItoValidatedProgressForm({ projectId, serviceId }: ItoFormProps) {
  return (
    <form action={createItoValidatedProgressAction}>
      <HiddenContext projectId={projectId} serviceId={serviceId} />
      <FormShell
        description="Contrasta avance reportado por contratista contra avance validado por ITO."
        title="Nuevo avance validado"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <FieldGroup className="space-y-2">
            <Label htmlFor="progressDate">Fecha</Label>
            <Input id="progressDate" name="progressDate" required type="date" />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="activityName">Partida / actividad</Label>
            <Input id="activityName" name="activityName" required />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="contractorReportedProgress">Avance contratista (%)</Label>
            <Input id="contractorReportedProgress" max="100" min="0" name="contractorReportedProgress" step="0.01" type="number" />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="itoValidatedProgress">Avance validado ITO (%)</Label>
            <Input id="itoValidatedProgress" max="100" min="0" name="itoValidatedProgress" step="0.01" type="number" />
          </FieldGroup>
          <FieldGroup className="space-y-2">
            <Label htmlFor="linkedToPaymentStatus">Asociado a Estado de Pago</Label>
            <Select id="linkedToPaymentStatus" name="linkedToPaymentStatus">
              <option value="no">No</option>
              <option value="yes">Sí</option>
            </Select>
          </FieldGroup>
          <FieldGroup className="space-y-2 md:col-span-2">
            <Label htmlFor="comments">Comentarios</Label>
            <Textarea id="comments" name="comments" />
          </FieldGroup>
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit">Registrar avance</Button>
        </div>
      </FormShell>
    </form>
  );
}
