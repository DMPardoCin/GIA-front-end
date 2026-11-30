// Lista de empleados, usada por tres módulos con permisos distintos:
// administración (crear, modificar y asignar rol), producción (crear, modificar y eliminar)
// y contabilidad (solo consultar).

import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { empleadosService } from '../../services/index.js';
import { useResource } from '../../hooks/useResource.js';
import { useForm } from '../../hooks/useForm.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { rules } from '../../utils/validators.js';
import { ROLE_LABELS, ROLES } from '../../config/roles.js';
import { CARGOS, toOptions } from '../../config/catalogos.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Modal from '../../components/ui/Modal.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import { Input, Select } from '../../components/ui/Field.jsx';

// Un mismo listado de empleados con permisos distintos según el módulo:
// - Administración: crear, consultar, modificar y asignar rol de acceso (RF01, RN01, RN02).
// - Producción: crear, consultar, modificar y eliminar.
// - Contabilidad: solo consultar.
export default function EmpleadosPage({ canCreate, canEdit, canDelete, canAssignRole, description }) {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useResource(() => empleadosService.list());
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const columns = [
    { key: 'nombre', header: 'Nombre', className: 'td-strong' },
    { key: 'cedula', header: 'Cédula', render: (r) => r.cedula || <span className="muted">—</span> },
    { key: 'cargo', header: 'Cargo' },
    { key: 'email', header: 'Correo' },
    { key: 'telefono', header: 'Teléfono', render: (r) => r.telefono || <span className="muted">—</span> },
    ...(canAssignRole ? [{
      key: 'rol', header: 'Acceso', searchValue: (r) => `${ROLE_LABELS[r.rol] || ''} ${r.tiene_acceso ? r.username : 'sin acceso'}`,
      render: (r) => (r.tiene_acceso
        ? <span><Badge tone="info">{ROLE_LABELS[r.rol] || r.rol}</Badge> <span className="muted small">{r.username}</span></span>
        : <span className="muted">Sin acceso{r.rol ? ` · ${ROLE_LABELS[r.rol] || r.rol}` : ''}</span>),
    }] : []),
    ...(canEdit || canDelete ? [{
      key: 'acciones', header: '', actions: true, align: 'right',
      render: (r) => (
        <div className="row-actions">
          {canEdit && <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing(r)} aria-label={`Modificar a ${r.nombre}`} />}
          {canDelete && r.id !== user.id && <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setDeleting(r)} aria-label={`Eliminar a ${r.nombre}`} />}
        </div>
      ),
    }] : []),
  ];

  return (
    <>
      <PageHeader title="Empleados" description={description}
        actions={canCreate && <Button icon={Plus} onClick={() => setEditing('new')}>Crear empleado</Button>} />
      <DataTable columns={columns} rows={data} loading={loading} error={error} onRetry={reload}
        searchPlaceholder="Buscar por nombre, cargo o correo" initialSort={{ key: 'nombre', dir: 'asc' }}
        emptyTitle="No hay empleados registrados" />
      {(canCreate || canEdit) && <EmpleadoForm empleado={editing} canAssignRole={canAssignRole} onClose={() => setEditing(null)} onSaved={reload} />}
      <ConfirmDialog open={!!deleting} danger title="Eliminar empleado" confirmLabel="Eliminar"
        message={deleting && `¿Eliminar a ${deleting.nombre}? Si participó en la producción de cajas o tiene préstamos registrados, el sistema no lo permitirá para conservar el historial.`}
        onClose={() => setDeleting(null)}
        onConfirm={async () => { await empleadosService.remove(deleting.id); toast.success(`${deleting.nombre} eliminado.`); reload(); }} />
    </>
  );
}

const ROL_OPTIONS = Object.values(ROLES).map((r) => ({ value: r, label: ROLE_LABELS[r] }));
const CARGO_OPTIONS = toOptions(CARGOS);
const PASSWORD_MIN = 8; // mínimo que exige el backend
const empty = { nombre: '', cedula: '', cargo: '', email: '', telefono: '', rol: '', acceso: false, username: '', password: '' };
const sinEspacios = (v) => (v && /\s/.test(v) ? 'No puede tener espacios.' : null);

// Formulario para crear o modificar un empleado.
// El rol es obligatorio para todo empleado (regla del backend). El acceso a GIA
// (usuario y contraseña) solo lo gestiona el administrador (RN02).
function EmpleadoForm({ empleado, canAssignRole, onClose, onSaved }) {
  const toast = useToast();
  const isNew = empleado === 'new';
  const teniaAcceso = !isNew && !!empleado?.tiene_acceso;
  const showRol = canAssignRole || isNew;
  const form = useForm(empty, (v) => ({
    nombre: [rules.required], cedula: [rules.required], cargo: [rules.required],
    email: [rules.required, rules.email], telefono: [rules.required, rules.phone],
    rol: showRol ? [rules.required] : [],
    username: canAssignRole && v.acceso ? [rules.required, sinEspacios] : [],
    password: canAssignRole && v.acceso && !teniaAcceso ? [rules.required, rules.minLength(PASSWORD_MIN)] : [rules.minLength(PASSWORD_MIN)],
  }), async (v) => {
    const payload = {
      nombre: v.nombre.trim(), cedula: v.cedula.trim(), cargo: v.cargo, email: v.email.trim(), telefono: v.telefono.trim(),
    };
    if (showRol) payload.rol = v.rol;
    // Solo el administrador envía el acceso (RN02).
    if (canAssignRole) {
      payload.acceso = !!v.acceso;
      if (v.acceso) {
        payload.username = v.username.trim();
        if (v.password) payload.password = v.password;
      }
    }
    const e = isNew ? await empleadosService.create(payload) : await empleadosService.update(empleado.id, payload);
    toast.success(isNew ? `${e.nombre} registrado.` : `Datos de ${e.nombre} actualizados.`);
    onSaved();
    onClose();
  });

  useEffect(() => {
    if (!empleado) return;
    form.setErrors({});
    form.setValues(isNew ? empty : {
      ...empty,
      nombre: empleado.nombre || '', cedula: empleado.cedula || '', cargo: empleado.cargo_codigo || '',
      email: empleado.email || '', telefono: empleado.telefono || '', rol: empleado.rol || '',
      acceso: !!empleado.tiene_acceso, username: empleado.username || '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empleado]);

  // Al activar el acceso, se propone el correo como nombre de usuario.
  const toggleAcceso = (checked) => {
    form.setValues((x) => ({ ...x, acceso: checked, username: x.username || (checked ? x.email.trim() : '') }));
  };

  return (
    <Modal open={!!empleado} onClose={onClose} title={isNew ? 'Crear empleado' : 'Modificar empleado'}
      footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button type="submit" form="empleado-form" loading={form.submitting}>{isNew ? 'Crear empleado' : 'Guardar cambios'}</Button></>}>
      <form id="empleado-form" onSubmit={form.handleSubmit} noValidate>
        <div className="grid-2">
          <Input label="Nombre completo" required className="span-2" {...form.bind('nombre')} />
          <Input label="Cédula" required inputMode="numeric" {...form.bind('cedula')} />
          <Select label="Cargo" required placeholder="Elige un cargo" options={CARGO_OPTIONS} {...form.bind('cargo')} />
          <Input label="Teléfono" inputMode="tel" required {...form.bind('telefono')} />
          <Input label="Correo" type="email" required {...form.bind('email')} />
          {showRol && (
            <Select label="Rol" required placeholder="Elige un rol" options={ROL_OPTIONS} className="span-2"
              hint={canAssignRole ? 'Define qué módulo ve el empleado si tiene acceso a GIA.' : 'El acceso a GIA lo habilita el administrador.'}
              {...form.bind('rol')} />
          )}
        </div>
        {canAssignRole && (
          <fieldset className="form-section">
            <legend>Acceso a GIA</legend>
            <label className="check">
              <input type="checkbox" checked={!!form.values.acceso} onChange={(e) => toggleAcceso(e.target.checked)} />
              <span>Puede iniciar sesión con su rol{teniaAcceso && !form.values.acceso ? <span className="muted"> · se eliminará su usuario</span> : null}</span>
            </label>
            {form.values.acceso && (
              <div className="grid-2">
                <Input label="Usuario" required autoComplete="off" hint="Con este nombre inicia sesión." {...form.bind('username')} />
                <Input label={teniaAcceso ? 'Nueva contraseña' : 'Contraseña inicial'} type="password" autoComplete="new-password"
                  required={!teniaAcceso} hint={teniaAcceso ? 'Déjala en blanco para no cambiarla.' : `Mínimo ${PASSWORD_MIN} caracteres.`} {...form.bind('password')} />
              </div>
            )}
          </fieldset>
        )}
        {form.formError && <p className="alert alert--error" role="alert">{form.formError}</p>}
      </form>
    </Modal>
  );
}
