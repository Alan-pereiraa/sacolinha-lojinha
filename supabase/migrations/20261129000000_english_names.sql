alter schema privado rename to private;
alter table private.config rename column chave to key;
alter table private.config rename column valor to value;

alter table public.lojas rename to stores;
alter table public.fornecedoras rename to suppliers;
alter table public.sacolas rename to bags;
alter table public.produtos rename to products;
alter table public.variantes rename to variants;
alter table public.vendas rename to sales;
alter table public.venda_itens rename to sale_items;
alter table public.parcelas rename to installments;

alter table public.stores rename column dono_id to owner_id;
alter table public.stores rename column nome to name;
alter table public.stores rename column cidade to city;
alter table public.stores rename column tema to theme;
alter table public.stores rename column fonte to font;
alter table public.stores rename column formato to photo_shape;
alter table public.stores rename column capa_url to cover_url;
alter table public.stores rename column wa_instancia to whatsapp_instance;
alter table public.stores rename column wa_grupo_id to whatsapp_group_id;
alter table public.stores rename column wa_grupo_nome to whatsapp_group_name;
alter table public.stores rename column criado_em to created_at;
alter table public.stores rename column cobranca_ativa to reminders_enabled;
alter table public.stores rename column cobranca_dias_antes to reminder_days_before;
alter table public.stores rename column cobranca_repetir_dias to reminder_repeat_days;
alter table public.stores rename column cobranca_max_atraso to reminder_max_overdue;
alter table public.stores rename column cobranca_mensagem to reminder_message;
alter table public.stores rename column chave_pix to pix_key;
alter table public.stores rename column cor_personalizada to custom_color;
alter table public.stores rename column aviso_topo to announcement;
alter table public.stores rename column destaque_etiqueta to hero_label;
alter table public.stores rename column destaque_titulo to hero_title;
alter table public.stores rename column destaque_texto to hero_text;
alter table public.stores rename column destaque_botao to hero_button;
alter table public.stores rename column novidades_titulo to new_arrivals_title;
alter table public.stores rename column sobre_titulo to about_title;
alter table public.stores rename column sobre_texto to about_text;
alter table public.stores rename column contato_texto to contact_text;
alter table public.stores rename column vantagens to perks;
alter table public.stores rename column secoes to sections;
alter table public.stores rename column segmento to segment;
alter table public.stores rename column categorias to categories;

alter table public.suppliers rename column loja_id to store_id;
alter table public.suppliers rename column nome to name;
alter table public.suppliers rename column percentual_lucro to commission_rate;
alter table public.suppliers rename column prazo_dias to default_term_days;
alter table public.suppliers rename column criado_em to created_at;

alter table public.bags rename column loja_id to store_id;
alter table public.bags rename column fornecedora_id to supplier_id;
alter table public.bags rename column nome to name;
alter table public.bags rename column recebida_em to received_on;
alter table public.bags rename column devolver_ate to return_by;
alter table public.bags rename column percentual_lucro to commission_rate;
alter table public.bags rename column fechada_em to closed_at;
alter table public.bags rename column criado_em to created_at;

alter table public.products rename column loja_id to store_id;
alter table public.products rename column sacola_id to bag_id;
alter table public.products rename column nome to name;
alter table public.products rename column categoria to category;
alter table public.products rename column descricao to description;
alter table public.products rename column cor to color;
alter table public.products rename column preco to price;
alter table public.products rename column fotos to photos;
alter table public.products rename column visivel to visible;
alter table public.products rename column novidade_enviada_em to broadcast_at;
alter table public.products rename column criado_em to created_at;

alter table public.variants rename column produto_id to product_id;
alter table public.variants rename column loja_id to store_id;
alter table public.variants rename column tamanho to size;
alter table public.variants rename column codigo_barras to barcode;
alter table public.variants rename column estoque to stock;
alter table public.variants rename column vendidos to sold_count;

alter table public.sales rename column loja_id to store_id;
alter table public.sales rename column sacola_id to bag_id;
alter table public.sales rename column lucro to commission;
alter table public.sales rename column forma_pagamento to payment_method;
alter table public.sales rename column parcelas to installment_count;
alter table public.sales rename column pago to paid;
alter table public.sales rename column cliente_nome to customer_name;
alter table public.sales rename column cliente_whatsapp to customer_whatsapp;
alter table public.sales rename column cobranca_automatica to auto_reminders;
alter table public.sales rename column criado_em to created_at;

update public.sales set customer_name = pagador where customer_name is null and pagador is not null;
alter table public.sales drop column pagador;

alter table public.sale_items rename column venda_id to sale_id;
alter table public.sale_items rename column variante_id to variant_id;
alter table public.sale_items rename column produto_nome to product_name;
alter table public.sale_items rename column tamanho to size;
alter table public.sale_items rename column preco to price;
alter table public.sale_items rename column quantidade to quantity;
alter table public.sale_items rename column sacola_id to bag_id;
alter table public.sale_items rename column lucro to commission;

alter table public.installments rename column loja_id to store_id;
alter table public.installments rename column venda_id to sale_id;
alter table public.installments rename column numero to number;
alter table public.installments rename column total_parcelas to installment_count;
alter table public.installments rename column valor to amount;
alter table public.installments rename column vence_em to due_on;
alter table public.installments rename column pago_em to paid_at;
alter table public.installments rename column lembretes to reminder_count;
alter table public.installments rename column lembretes_atraso to overdue_reminder_count;
alter table public.installments rename column ultimo_lembrete_em to last_reminder_on;
alter table public.installments rename column criado_em to created_at;

alter table public.stores
  drop constraint if exists lojas_tema_check,
  drop constraint if exists lojas_fonte_check,
  drop constraint if exists lojas_formato_check,
  drop constraint if exists lojas_segmento_check;
alter table public.bags drop constraint if exists sacolas_status_check;
alter table public.sales drop constraint if exists vendas_forma_pagamento_check;

update public.stores set theme = case theme
  when 'roxo' then 'purple'
  when 'azul' then 'blue'
  when 'neutro' then 'neutral'
  when 'marinho' then 'navy'
  when 'vermelho' then 'red'
  when 'verde' then 'green'
  when 'rosa' then 'pink'
  when 'lilas' then 'lilac'
  when 'pessego' then 'peach'
  when 'salvia' then 'sage'
  else 'purple'
end;

update public.stores set font = case font
  when 'esportiva' then 'sporty'
  when 'moderna' then 'modern'
  when 'elegante' then 'elegant'
  when 'romantica' then 'romantic'
  else 'modern'
end;

update public.stores set photo_shape = case photo_shape
  when 'reto' then 'square'
  when 'suave' then 'soft'
  when 'arco' then 'arch'
  else 'soft'
end;

update public.stores set segment = case segment
  when 'lingerie' then 'lingerie'
  when 'roupas' then 'clothing'
  when 'semijoias' then 'jewelry'
  when 'cosmeticos' then 'cosmetics'
  when 'calcados' then 'shoes'
  when 'acessorios' then 'accessories'
  else 'assorted'
end;

update public.stores
   set perks = (
     select coalesce(jsonb_agg(jsonb_build_object('title', p->>'titulo', 'text', p->>'texto')), '[]'::jsonb)
       from jsonb_array_elements(perks) p
   )
 where perks is not null;

update public.stores
   set sections = (
     select coalesce(jsonb_agg(jsonb_build_object(
              'id', case s->>'id'
                      when 'destaque' then 'hero'
                      when 'vantagens' then 'perks'
                      when 'novidades' then 'new_arrivals'
                      when 'sobre' then 'about'
                      when 'contato' then 'contact'
                      else s->>'id'
                    end,
              'visible', coalesce((s->>'visivel')::boolean, true)
            ) order by ord), '[]'::jsonb)
       from jsonb_array_elements(sections) with ordinality as t(s, ord)
   );

update public.bags set status = case status when 'aberta' then 'open' else 'closed' end;

update public.sales set payment_method = case payment_method
  when 'cartao' then 'card'
  when 'dinheiro' then 'cash'
  when 'fiado' then 'tab'
  else payment_method
end;

alter table public.stores
  alter column theme set default 'purple',
  alter column font set default 'modern',
  alter column photo_shape set default 'soft',
  alter column segment set default 'assorted',
  alter column sections set default
    '[{"id":"hero","visible":true},{"id":"perks","visible":true},{"id":"new_arrivals","visible":true},{"id":"about","visible":false},{"id":"contact","visible":true}]'::jsonb,
  add constraint stores_theme_check
    check (theme in ('purple','blue','neutral','navy','red','green','pink','lilac','peach','sage')),
  add constraint stores_font_check check (font in ('sporty','modern','elegant','romantic')),
  add constraint stores_photo_shape_check check (photo_shape in ('square','soft','arch')),
  add constraint stores_segment_check
    check (segment in ('lingerie','clothing','jewelry','cosmetics','shoes','accessories','assorted'));

alter table public.bags
  alter column status set default 'open',
  add constraint bags_status_check check (status in ('open','closed'));

alter table public.sales
  add constraint sales_payment_method_check check (payment_method in ('pix','card','cash','tab'));

alter table public.variants alter column size set default 'Único';
alter table public.products alter column category set default 'Outros';

alter table public.stores rename constraint lojas_pkey to stores_pkey;
alter table public.stores rename constraint lojas_dono_id_key to stores_owner_id_key;
alter table public.stores rename constraint lojas_dono_id_fkey to stores_owner_id_fkey;
alter table public.stores rename constraint lojas_slug_key to stores_slug_key;
alter table public.stores rename constraint lojas_slug_check to stores_slug_check;
alter table public.stores rename constraint lojas_nome_check to stores_name_check;
alter table public.stores rename constraint lojas_wa_instancia_key to stores_whatsapp_instance_key;
alter table public.stores rename constraint lojas_cobranca_dias_antes_check to stores_reminder_days_before_check;
alter table public.stores rename constraint lojas_cobranca_repetir_dias_check to stores_reminder_repeat_days_check;
alter table public.stores rename constraint lojas_cobranca_max_atraso_check to stores_reminder_max_overdue_check;
alter table public.stores rename constraint lojas_cobranca_mensagem_check to stores_reminder_message_check;
alter table public.stores rename constraint lojas_chave_pix_check to stores_pix_key_check;
alter table public.stores rename constraint lojas_cor_personalizada_check to stores_custom_color_check;
alter table public.stores rename constraint lojas_aviso_topo_check to stores_announcement_check;
alter table public.stores rename constraint lojas_destaque_etiqueta_check to stores_hero_label_check;
alter table public.stores rename constraint lojas_destaque_titulo_check to stores_hero_title_check;
alter table public.stores rename constraint lojas_destaque_texto_check to stores_hero_text_check;
alter table public.stores rename constraint lojas_destaque_botao_check to stores_hero_button_check;
alter table public.stores rename constraint lojas_novidades_titulo_check to stores_new_arrivals_title_check;
alter table public.stores rename constraint lojas_sobre_titulo_check to stores_about_title_check;
alter table public.stores rename constraint lojas_sobre_texto_check to stores_about_text_check;
alter table public.stores rename constraint lojas_contato_texto_check to stores_contact_text_check;
alter table public.stores rename constraint lojas_vantagens_check to stores_perks_check;
alter table public.stores rename constraint lojas_secoes_check to stores_sections_check;
alter table public.stores rename constraint lojas_instagram_check to stores_instagram_check;
alter table public.stores rename constraint lojas_tiktok_check to stores_tiktok_check;
alter table public.stores rename constraint lojas_categorias_check to stores_categories_check;

alter table public.suppliers rename constraint fornecedoras_pkey to suppliers_pkey;
alter table public.suppliers rename constraint fornecedoras_loja_id_fkey to suppliers_store_id_fkey;
alter table public.suppliers rename constraint fornecedoras_loja_id_nome_key to suppliers_store_id_name_key;
alter table public.suppliers rename constraint fornecedoras_nome_check to suppliers_name_check;
alter table public.suppliers rename constraint fornecedoras_percentual_lucro_check to suppliers_commission_rate_check;
alter table public.suppliers rename constraint fornecedoras_prazo_dias_check to suppliers_default_term_days_check;

alter table public.bags rename constraint sacolas_pkey to bags_pkey;
alter table public.bags rename constraint sacolas_loja_id_fkey to bags_store_id_fkey;
alter table public.bags rename constraint sacolas_fornecedora_id_fkey to bags_supplier_id_fkey;
alter table public.bags rename constraint sacolas_percentual_lucro_check to bags_commission_rate_check;

alter table public.products rename constraint produtos_pkey to products_pkey;
alter table public.products rename constraint produtos_loja_id_fkey to products_store_id_fkey;
alter table public.products rename constraint produtos_sacola_id_fkey to products_bag_id_fkey;
alter table public.products rename constraint produtos_nome_check to products_name_check;
alter table public.products rename constraint produtos_categoria_check to products_category_check;
alter table public.products rename constraint produtos_preco_check to products_price_check;

alter table public.variants rename constraint variantes_pkey to variants_pkey;
alter table public.variants rename constraint variantes_produto_id_fkey to variants_product_id_fkey;
alter table public.variants rename constraint variantes_loja_id_fkey to variants_store_id_fkey;
alter table public.variants rename constraint variantes_loja_id_codigo_barras_key to variants_store_id_barcode_key;
alter table public.variants rename constraint variantes_estoque_check to variants_stock_check;
alter table public.variants rename constraint variantes_vendidos_check to variants_sold_count_check;

alter table public.sales rename constraint vendas_pkey to sales_pkey;
alter table public.sales rename constraint vendas_loja_id_fkey to sales_store_id_fkey;
alter table public.sales rename constraint vendas_sacola_id_fkey to sales_bag_id_fkey;
alter table public.sales rename constraint vendas_parcelas_check to sales_installment_count_check;

alter table public.sale_items rename constraint venda_itens_pkey to sale_items_pkey;
alter table public.sale_items rename constraint venda_itens_venda_id_fkey to sale_items_sale_id_fkey;
alter table public.sale_items rename constraint venda_itens_variante_id_fkey to sale_items_variant_id_fkey;
alter table public.sale_items rename constraint venda_itens_sacola_id_fkey to sale_items_bag_id_fkey;
alter table public.sale_items rename constraint venda_itens_quantidade_check to sale_items_quantity_check;

alter table public.installments rename constraint parcelas_pkey to installments_pkey;
alter table public.installments rename constraint parcelas_loja_id_fkey to installments_store_id_fkey;
alter table public.installments rename constraint parcelas_venda_id_fkey to installments_sale_id_fkey;
alter table public.installments rename constraint parcelas_numero_check to installments_number_check;
alter table public.installments rename constraint parcelas_total_parcelas_check to installments_installment_count_check;
alter table public.installments rename constraint parcelas_valor_check to installments_amount_check;

alter index public.sacolas_uma_aberta_por_empresa rename to bags_one_open_per_supplier;
alter index public.produtos_loja_idx rename to products_store_idx;
alter index public.produtos_loja_categoria_idx rename to products_store_category_idx;
alter index public.variantes_produto_idx rename to variants_product_idx;
alter index public.vendas_loja_idx rename to sales_store_idx;
alter index public.venda_itens_venda_idx rename to sale_items_sale_idx;
alter index public.venda_itens_sacola_idx rename to sale_items_bag_idx;
alter index public.parcelas_loja_aberto_idx rename to installments_store_unpaid_idx;
alter index public.parcelas_venda_idx rename to installments_sale_idx;
alter index public.fornecedoras_loja_idx rename to suppliers_store_idx;

alter policy "lojas: leitura pública" on public.stores rename to "stores: public read";
alter policy "lojas: dona atualiza" on public.stores rename to "stores: owner updates";
alter policy "fornecedoras: dona" on public.suppliers rename to "suppliers: owner";
alter policy "sacolas: dona" on public.bags rename to "bags: owner";
alter policy "produtos: vitrine" on public.products rename to "products: storefront";
alter policy "produtos: dona" on public.products rename to "products: owner";
alter policy "variantes: vitrine" on public.variants rename to "variants: storefront";
alter policy "variantes: dona" on public.variants rename to "variants: owner";
alter policy "vendas: dona" on public.sales rename to "sales: owner";
alter policy "venda_itens: dona" on public.sale_items rename to "sale_items: owner";
alter policy "parcelas: dona" on public.installments rename to "installments: owner";
alter policy "fotos: dona envia" on storage.objects rename to "photos: owner uploads";
alter policy "fotos: dona altera" on storage.objects rename to "photos: owner updates";
alter policy "fotos: dona apaga" on storage.objects rename to "photos: owner deletes";

alter function public.minha_loja_id() rename to my_store_id;
create or replace function public.my_store_id()
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select id from public.stores where owner_id = auth.uid()
$$;

alter function public.hoje_brasil() rename to today_brazil;

drop function public.slug_disponivel(text);
create function public.is_slug_available(p_slug text)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select not exists (select 1 from public.stores where slug = lower(p_slug))
$$;
grant execute on function public.is_slug_available(text) to anon, authenticated;

alter function public.sincronizar_venda_paga() rename to sync_sale_paid;
create or replace function public.sync_sale_paid()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.sales s
     set paid = not exists (select 1 from public.installments i where i.sale_id = s.id and i.paid_at is null)
   where s.id = coalesce(new.sale_id, old.sale_id);
  return null;
end;
$$;
revoke execute on function public.sync_sale_paid() from public, anon, authenticated;

drop trigger parcelas_sincroniza_venda on public.installments;
create trigger installments_sync_sale_paid
  after insert or update of paid_at or delete on public.installments
  for each row execute function public.sync_sale_paid();

alter function public.validar_sacola_da_loja() rename to check_bag_store;
create or replace function public.check_bag_store()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.supplier_id is not null
     and not exists (select 1 from public.suppliers s where s.id = new.supplier_id and s.store_id = new.store_id) then
    raise exception 'Empresa de outra loja' using errcode = '42501';
  end if;
  return new;
end;
$$;

alter function public.validar_produto_da_loja() rename to check_product_store;
create or replace function public.check_product_store()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.bag_id is not null
     and not exists (select 1 from public.bags b where b.id = new.bag_id and b.store_id = new.store_id) then
    raise exception 'Sacola de outra loja' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger sacolas_mesma_loja on public.bags;
create trigger bags_same_store before insert or update of supplier_id, store_id on public.bags
  for each row execute function public.check_bag_store();
drop trigger produtos_mesma_loja on public.products;
create trigger products_same_store before insert or update of bag_id, store_id on public.products
  for each row execute function public.check_product_store();

alter function public.criar_loja_no_cadastro() rename to create_store_on_signup;
create or replace function public.create_store_on_signup()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_store uuid;
  v_supplier uuid;
  v_received date := coalesce(nullif(m->>'bag_received_on','')::date, current_date);
  v_days int := coalesce(nullif(m->>'bag_term_days','')::int, 60);
  v_rate numeric := coalesce(nullif(m->>'commission_rate','')::numeric, 30);
  v_segment text := coalesce(nullif(m->>'segment',''), 'assorted');
begin
  if m ? 'store_slug' then
    if v_segment not in ('lingerie','clothing','jewelry','cosmetics','shoes','accessories','assorted') then
      v_segment := 'assorted';
    end if;

    insert into public.stores (owner_id, name, slug, city, whatsapp, theme, segment)
    values (
      new.id,
      coalesce(nullif(m->>'store_name',''), 'Minha loja'),
      lower(m->>'store_slug'),
      nullif(m->>'city',''),
      nullif(regexp_replace(coalesce(m->>'whatsapp',''), '\D', '', 'g'), ''),
      coalesce(nullif(m->>'theme',''), 'purple'),
      v_segment
    )
    returning id into v_store;

    insert into public.suppliers (store_id, name, commission_rate, default_term_days)
    values (v_store, coalesce(nullif(trim(m->>'supplier_name'),''), 'Minha revendedora'), v_rate, greatest(7, least(v_days, 180)))
    returning id into v_supplier;

    insert into public.bags (store_id, supplier_id, name, received_on, return_by, commission_rate)
    values (
      v_store, v_supplier,
      'Sacola de ' || (array['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho',
                             'Agosto','Setembro','Outubro','Novembro','Dezembro'])[extract(month from v_received)::int],
      v_received,
      v_received + v_days,
      v_rate
    );
  end if;
  return new;
end;
$$;
revoke execute on function public.create_store_on_signup() from public, anon, authenticated;

drop function public.finalizar_venda(jsonb, text, int, text);
drop function public.finalizar_venda(jsonb, text, int, text, text, date, boolean, boolean);

create function public.finalize_sale(
  p_items              jsonb,
  p_payment_method     text,
  p_installment_count  int     default 1,
  p_customer_name      text    default null,
  p_customer_whatsapp  text    default null,
  p_first_due_on       date    default null,
  p_due_by_bag_return  boolean default false,
  p_auto_reminders     boolean default true
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_store       uuid := public.my_store_id();
  v_today       date := public.today_brazil();
  v_sale        uuid;
  v_total       numeric(10,2) := 0;
  v_commission  numeric(10,2) := 0;
  v_count       int := greatest(1, least(coalesce(p_installment_count, 1), 12));
  v_whatsapp    text := nullif(regexp_replace(coalesce(p_customer_whatsapp, ''), '\D', '', 'g'), '');
  v_name        text := nullif(trim(coalesce(p_customer_name, '')), '');
  v_is_tab      boolean := p_payment_method = 'tab';
  v_base        numeric(10,2);
  v_due         date;
  v_last_due    date;
  v_days        int;
  v_bags        uuid[] := '{}';
  v_item_comm   numeric(10,2);
  it            jsonb;
  v_variant     record;
  v_qty         int;
  i             int;
begin
  if v_store is null then
    raise exception 'Sem loja para este usuário' using errcode = '42501';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Nenhuma peça na venda';
  end if;
  if p_payment_method not in ('pix','card','cash','tab') then
    raise exception 'Forma de pagamento inválida';
  end if;
  if v_is_tab and v_name is null then
    raise exception 'Caderninho: informe o nome de quem vai pagar';
  end if;
  if v_whatsapp is not null and char_length(v_whatsapp) between 10 and 11 then
    v_whatsapp := '55' || v_whatsapp;
  end if;
  if v_whatsapp is not null and char_length(v_whatsapp) not between 12 and 13 then
    raise exception 'WhatsApp da cliente inválido: use DDD + número';
  end if;

  insert into public.sales (store_id, bag_id, total, commission, payment_method, installment_count,
                            customer_name, customer_whatsapp, auto_reminders, paid)
  values (v_store, null, 0, 0, p_payment_method,
          case when v_is_tab then v_count else 1 end,
          v_name,
          case when v_is_tab then v_whatsapp end,
          v_is_tab and v_whatsapp is not null and coalesce(p_auto_reminders, true),
          not v_is_tab)
  returning id into v_sale;

  for it in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, coalesce((it->>'quantity')::int, 1));

    select v.id, v.size, v.stock, p.name, p.price, p.bag_id, coalesce(b.commission_rate, 0) as rate
      into v_variant
      from public.variants v
      join public.products p on p.id = v.product_id
      left join public.bags b on b.id = p.bag_id
     where v.id = (it->>'variant_id')::uuid
       and v.store_id = v_store
     for update of v;

    if not found then
      raise exception 'Peça não encontrada';
    end if;
    if v_variant.stock < v_qty then
      raise exception 'Sem estoque: % (%)', v_variant.name, v_variant.size;
    end if;

    update public.variants
       set stock = stock - v_qty, sold_count = sold_count + v_qty
     where id = v_variant.id;

    v_item_comm := round(v_variant.price * v_qty * v_variant.rate / 100, 2);
    insert into public.sale_items (sale_id, variant_id, product_name, size, price, quantity, bag_id, commission)
    values (v_sale, v_variant.id, v_variant.name, v_variant.size, v_variant.price, v_qty, v_variant.bag_id, v_item_comm);

    v_total := v_total + v_variant.price * v_qty;
    v_commission := v_commission + v_item_comm;
    if v_variant.bag_id is not null and not (v_variant.bag_id = any (v_bags)) then
      v_bags := v_bags || v_variant.bag_id;
    end if;
  end loop;

  update public.sales
     set total = v_total,
         commission = v_commission,
         bag_id = case when cardinality(v_bags) = 1 then v_bags[1] end
   where id = v_sale;

  if v_is_tab then
    select min(return_by) into v_last_due from public.bags
     where store_id = v_store and status = 'open'
       and (cardinality(v_bags) = 0 or id = any (v_bags));

    v_base := trunc(v_total / v_count, 2);
    for i in 1..v_count loop
      if coalesce(p_due_by_bag_return, false) and v_last_due is not null then
        v_days := greatest(0, v_last_due - v_today);
        v_due := v_today + ceil(v_days::numeric * i / v_count)::int;
      else
        v_due := (coalesce(p_first_due_on, v_today + 30) + make_interval(months => i - 1))::date;
      end if;
      insert into public.installments (store_id, sale_id, number, installment_count, amount, due_on)
      values (v_store, v_sale, i, v_count,
              case when i = v_count then v_total - v_base * (v_count - 1) else v_base end,
              v_due);
    end loop;
  end if;

  return v_sale;
end;
$$;
revoke execute on function public.finalize_sale(jsonb, text, int, text, text, date, boolean, boolean) from public, anon;
grant execute on function public.finalize_sale(jsonb, text, int, text, text, date, boolean, boolean) to authenticated;

drop function public.cobrancas_do_dia(text);
drop function public.registrar_cobranca(text, uuid, text);
drop function private.segredo_ok(text);

create function private.is_valid_secret(p_secret text)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(p_secret, '') <> ''
     and exists (
       select 1 from private.config
        where key = 'cron_hash'
          and value = encode(extensions.digest(p_secret, 'sha256'), 'hex')
     )
$$;
revoke execute on function private.is_valid_secret(text) from public, anon, authenticated;

create function public.due_reminders(p_secret text)
returns table (
  installment_id uuid, kind text, store_name text, store_slug text, whatsapp_instance text,
  message_template text, pix_key text, customer_name text, customer_whatsapp text,
  number int, installment_count int, amount numeric, due_on date
)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_today date := public.today_brazil();
begin
  if not private.is_valid_secret(p_secret) then
    raise exception 'não autorizado' using errcode = '42501';
  end if;
  return query
  select i.id,
         case when i.due_on > v_today then 'before'
              when i.due_on = v_today then 'due_today'
              else 'overdue' end,
         st.name, st.slug, st.whatsapp_instance, st.reminder_message, st.pix_key,
         s.customer_name, s.customer_whatsapp, i.number, i.installment_count, i.amount, i.due_on
    from public.installments i
    join public.sales s on s.id = i.sale_id
    join public.stores st on st.id = i.store_id
   where i.paid_at is null
     and s.auto_reminders
     and s.customer_whatsapp is not null
     and st.reminders_enabled
     and st.whatsapp_instance is not null
     and (i.last_reminder_on is null or i.last_reminder_on < v_today)
     and (
           (st.reminder_days_before > 0 and i.due_on - st.reminder_days_before = v_today)
        or i.due_on = v_today
        or (i.due_on < v_today
            and i.overdue_reminder_count < st.reminder_max_overdue
            and v_today - greatest(i.due_on, coalesce(i.last_reminder_on, i.due_on)) >= st.reminder_repeat_days)
         )
   order by st.id, i.due_on
   limit 200;
end;
$$;
revoke execute on function public.due_reminders(text) from public, authenticated;
grant execute on function public.due_reminders(text) to anon;

create function public.record_reminder(p_secret text, p_installment uuid, p_kind text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not private.is_valid_secret(p_secret) then
    raise exception 'não autorizado' using errcode = '42501';
  end if;
  update public.installments
     set last_reminder_on = public.today_brazil(),
         reminder_count = reminder_count + 1,
         overdue_reminder_count = overdue_reminder_count + case when p_kind = 'overdue' then 1 else 0 end
   where id = p_installment and paid_at is null;
end;
$$;
revoke execute on function public.record_reminder(text, uuid, text) from public, authenticated;
grant execute on function public.record_reminder(text, uuid, text) to anon;
