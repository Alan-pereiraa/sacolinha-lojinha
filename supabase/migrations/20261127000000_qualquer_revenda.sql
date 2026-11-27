-- Sacolinha para qualquer revenda (joias, roupas, cosméticos, camisetas de time…)
--  • a loja diz o que revende (segmento) e tem as próprias categorias
--  • a categoria do produto passa a ser texto livre (o nome que aparece na vitrine)
--  • novos temas neutros para a vitrine; lojas novas começam no visual neutro
--  • produto sem tamanho: a variante fica com tamanho "Único" (o app esconde)

-- ─────────────────────────────────────────── segmento e categorias da loja

alter table public.lojas
  add column segmento   text not null default 'variados'
    check (segmento in ('lingerie','roupas','semijoias','cosmeticos','calcados','acessorios','variados')),
  add column categorias text[]
    check (categorias is null or cardinality(categorias) <= 30);

-- quem já usa a Sacolinha começou pela lingerie
update public.lojas set segmento = 'lingerie';

grant select (segmento, categorias) on public.lojas to anon;

-- ─────────────────────────────────────────── categoria do produto: texto livre

alter table public.produtos drop constraint if exists produtos_categoria_check;

update public.produtos set categoria = case categoria
  when 'conjuntos' then 'Conjuntos'
  when 'sutias'    then 'Sutiãs'
  when 'calcinhas' then 'Calcinhas'
  when 'bodies'    then 'Bodies'
  when 'camisolas' then 'Camisolas'
  when 'outros'    then 'Outros'
  else categoria
end;

alter table public.produtos
  alter column categoria set default 'Outros',
  add constraint produtos_categoria_check check (char_length(trim(categoria)) between 1 and 40);

create index if not exists produtos_loja_categoria_idx on public.produtos (loja_id, categoria);

-- ─────────────────────────────────────────── visual da vitrine: temas e letras novos

alter table public.lojas
  drop constraint if exists lojas_tema_check,
  drop constraint if exists lojas_fonte_check,
  drop constraint if exists lojas_formato_check;

alter table public.lojas
  add constraint lojas_tema_check
    check (tema in ('neutro','marinho','vermelho','verde','rosa','lilas','pessego','salvia')),
  add constraint lojas_fonte_check
    check (fonte in ('esportiva','moderna','elegante','romantica')),
  add constraint lojas_formato_check
    check (formato in ('reto','suave','arco')),
  alter column tema    set default 'neutro',
  alter column fonte   set default 'moderna',
  alter column formato set default 'reto';

-- ─────────────────────────────────────────── tamanho: "Único" quando o produto não tem

alter table public.variantes alter column tamanho set default 'Único';

-- ─────────────────────────────────────────── cadastro: guarda o segmento escolhido

create or replace function public.criar_loja_no_cadastro()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_loja uuid;
  v_empresa uuid;
  v_recebida date := coalesce(nullif(m->>'sacola_recebida_em','')::date, current_date);
  v_dias int := coalesce(nullif(m->>'sacola_dias','')::int, 60);
  v_pct numeric := coalesce(nullif(m->>'percentual_lucro','')::numeric, 30);
  v_segmento text := coalesce(nullif(m->>'segmento',''), 'variados');
begin
  if m ? 'loja_slug' then
    if v_segmento not in ('lingerie','roupas','semijoias','cosmeticos','calcados','acessorios','variados') then
      v_segmento := 'variados';
    end if;

    insert into public.lojas (dono_id, nome, slug, cidade, whatsapp, tema, segmento)
    values (
      new.id,
      coalesce(nullif(m->>'loja_nome',''), 'Minha loja'),
      lower(m->>'loja_slug'),
      nullif(m->>'cidade',''),
      nullif(regexp_replace(coalesce(m->>'whatsapp',''), '\D', '', 'g'), ''),
      coalesce(nullif(m->>'tema',''), 'neutro'),
      v_segmento
    )
    returning id into v_loja;

    insert into public.fornecedoras (loja_id, nome, percentual_lucro, prazo_dias)
    values (v_loja, coalesce(nullif(trim(m->>'empresa_nome'),''), 'Minha revendedora'), v_pct, greatest(7, least(v_dias, 180)))
    returning id into v_empresa;

    insert into public.sacolas (loja_id, fornecedora_id, nome, recebida_em, devolver_ate, percentual_lucro)
    values (
      v_loja, v_empresa,
      'Sacola de ' || (array['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho',
                             'Agosto','Setembro','Outubro','Novembro','Dezembro'])[extract(month from v_recebida)::int],
      v_recebida,
      v_recebida + v_dias,
      v_pct
    );
  end if;
  return new;
end;
$$;
revoke execute on function public.criar_loja_no_cadastro() from public, anon, authenticated;
