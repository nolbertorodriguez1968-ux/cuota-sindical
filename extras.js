-- EJECUTAR en SQL Editor (después de migracion3.sql)
create table comprobantes(id bigserial primary key, declaracion_id bigint not null references declaraciones,
  entidad_id int not null references entidades, cbu_origen text, cuit_empleador text, importe numeric not null, fecha date,
  archivo text, texto text, estado text not null default 'diferencia' check (estado in ('conciliado','diferencia','rechazado')),
  detalle text, creado_por uuid not null default auth.uid(), creado timestamptz not null default now());
create table recibos(id bigserial primary key, comprobante_id bigint references comprobantes,
  declaracion_id bigint not null references declaraciones, entidad_id int not null references entidades,
  empresa_razon text not null, empresa_cuit text not null, periodo date not null, importe numeric not null,
  fecha_pago date, cbu_origen text, estado text not null default 'emitido' check (estado in ('emitido','anulado')),
  creado timestamptz not null default now());
create unique index recibo_unico on recibos(declaracion_id, entidad_id) where estado='emitido';
alter table comprobantes enable row level security; alter table recibos enable row level security;
create policy comp_ver on comprobantes for select using (creado_por=auth.uid());
create policy comp_super on comprobantes for all using (es_super()) with check (es_super());
create policy rec_ver on recibos for select using (declaracion_id in (select id from declaraciones where creado_por=auth.uid()));
create policy rec_super on recibos for all using (es_super()) with check (es_super());

-- Archivos de comprobantes (almacenamiento privado)
insert into storage.buckets(id, name, public) values ('comprobantes','comprobantes',false) on conflict do nothing;
create policy comp_subir on storage.objects for insert to authenticated
  with check (bucket_id='comprobantes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy comp_leer on storage.objects for select to authenticated
  using (bucket_id='comprobantes' and ((storage.foldername(name))[1] = auth.uid()::text or es_super()));

-- Compara el comprobante con la boleta y emite el recibo si todo coincide
create function registrar_comprobante(p_decl bigint, p_entidad int, p_cbu text, p_cuit text, p_importe numeric,
  p_fecha date, p_archivo text, p_texto text) returns jsonb
language plpgsql security definer set search_path=public as $$
declare d declaraciones%rowtype; em empresas%rowtype; en entidades%rowtype; esperado numeric; det text := ''; est text; cid bigint; rid bigint;
begin
  if mi_rol() not in ('rrhh','contador') and not es_super() then raise exception 'Sin permiso'; end if;
  select * into d from declaraciones where id=p_decl and (creado_por=auth.uid() or es_super());
  if not found then raise exception 'Declaración inexistente'; end if;
  select * into em from empresas where id=d.empresa_id;
  select * into en from entidades where id=p_entidad;
  esperado := (d.montos->>en.nombre)::numeric;
  if esperado is null then raise exception 'Esa declaración no incluye boleta de %', en.nombre; end if;
  if regexp_replace(coalesce(p_cuit,''),'\D','','g') <> em.cuit then det := det||'El CUIT del empleador no coincide. '; end if;
  if regexp_replace(coalesce(p_cbu,''),'\D','','g') <> em.cbu_origen then det := det||'El CBU de origen no coincide. '; end if;
  if abs(p_importe - esperado) > 0.01 then det := det||'El importe ('||p_importe||') difiere de la boleta ('||esperado||'). '; end if;
  est := case when det = '' then 'conciliado' else 'diferencia' end;
  insert into comprobantes(declaracion_id, entidad_id, cbu_origen, cuit_empleador, importe, fecha, archivo, texto, estado, detalle)
  values (p_decl, p_entidad, p_cbu, p_cuit, p_importe, p_fecha, p_archivo, p_texto, est, nullif(det,'')) returning id into cid;
  if est = 'conciliado' then
    begin
      insert into recibos(comprobante_id, declaracion_id, entidad_id, empresa_razon, empresa_cuit, periodo, importe, fecha_pago, cbu_origen)
      values (cid, d.id, p_entidad, em.razon_social, em.cuit, d.periodo, p_importe, p_fecha, em.cbu_origen) returning id into rid;
    exception when unique_violation then
      est := 'diferencia'; det := 'Ya existe un recibo emitido para esta boleta.';
      update comprobantes set estado=est, detalle=det where id=cid;
    end;
  end if;
  return jsonb_build_object('estado', est, 'detalle', det, 'recibo_id', rid);
end $$;

-- El administrador puede emitir el recibo a mano cuando hay diferencias
create function emitir_recibo(p_comp bigint) returns bigint
language plpgsql security definer set search_path=public as $$
declare c comprobantes%rowtype; d declaraciones%rowtype; em empresas%rowtype; rid bigint;
begin
  if not es_super() then raise exception 'Sin permiso'; end if;
  select * into c from comprobantes where id=p_comp;
  select * into d from declaraciones where id=c.declaracion_id;
  select * into em from empresas where id=d.empresa_id;
  insert into recibos(comprobante_id, declaracion_id, entidad_id, empresa_razon, empresa_cuit, periodo, importe, fecha_pago, cbu_origen)
  values (c.id, d.id, c.entidad_id, em.razon_social, em.cuit, d.periodo, c.importe, c.fecha, c.cbu_origen) returning id into rid;
  update comprobantes set estado='conciliado', detalle=coalesce(detalle,'')||' (aprobado por el administrador)' where id=c.id;
  return rid;
end $$;
