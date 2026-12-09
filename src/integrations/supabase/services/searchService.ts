import { supabase } from '../client';

export type SearchResultType = 'purchase_order' | 'service_order' | 'quote_request' | 'supplier' | 'material';

export interface SearchResult {
    id: string;
    title: string;
    subtitle: string;
    type: SearchResultType;
    url: string;
}

export const searchService = {
    unifiedSearch: async (query: string): Promise<SearchResult[]> => {
        if (!query || query.length < 2) return [];

        const searchTerm = `%${query}%`;
        const results: SearchResult[] = [];

        try {
            // 1. Search Suppliers
            const { data: suppliers } = await supabase
                .from('suppliers')
                .select('id, name, rif, rubros')
                .or(`name.ilike.${searchTerm},rif.ilike.${searchTerm},rubros.ilike.${searchTerm}`)
                .limit(5);

            const foundSupplierIds: string[] = [];
            if (suppliers) {
                suppliers.forEach(s => {
                    foundSupplierIds.push(s.id);
                    const rubrosSuffix = s.rubros ? ` | Rubros: ${s.rubros}` : '';
                    results.push({
                        id: s.id,
                        title: s.name,
                        subtitle: `Proveedor - RIF: ${s.rif}${rubrosSuffix}`,
                        type: 'supplier',
                        url: `/suppliers/${s.id}`
                    });
                });
            }

            // 2. Search Materials & Related Documents
            const { data: materials } = await supabase.rpc('search_materials_by_substring', { search_query: query });

            if (materials && materials.length > 0) {
                const materialIds = materials.map(m => m.id);

                materials.forEach(m => {
                    results.push({
                        id: m.id,
                        title: m.name,
                        subtitle: `Material - Código: ${m.code || 'S/N'}`,
                        type: 'material',
                        url: `/material/${m.id}`
                    });
                });

                // --- CROSS-TABLE DOCUMENT SEARCH BY MATERIAL ---

                // A. Quote Request Items
                const { data: qrItems } = await supabase
                    .from('quote_request_items')
                    .select('request_id, quote_requests(id, suppliers(name))')
                    .in('material_id', materialIds)
                    .limit(2);

                if (qrItems) {
                    (qrItems as unknown as Array<{ quote_requests?: { id: string; suppliers?: { name?: string | null } | null } | null }>).forEach((item) => {
                        if (item.quote_requests && !results.some(r => r.id === item.quote_requests?.id)) {
                            results.push({
                                id: item.quote_requests.id,
                                title: `SC vinculada a material`,
                                subtitle: `ID: ${item.quote_requests.id.substring(0, 8)} - Prov: ${item.quote_requests.suppliers?.name || 'Varios'}`,
                                type: 'quote_request',
                                url: `/quote-requests/${item.quote_requests.id}`
                            });
                        }
                    });
                }

                // B. Purchase Order Items
                const { data: poItems } = await supabase
                    .from('purchase_order_items')
                    .select('order_id, purchase_orders(id, sequence_number, suppliers(name))')
                    .in('material_id', materialIds)
                    .limit(2);

                if (poItems) {
                    (poItems as unknown as Array<{ purchase_orders?: { id: string; sequence_number?: number | null; suppliers?: { name?: string | null } | null } | null }>).forEach((item) => {
                        if (item.purchase_orders && !results.some(r => r.id === item.purchase_orders?.id)) {
                            results.push({
                                id: item.purchase_orders.id,
                                title: `OC vinculada a material`,
                                subtitle: `OC #${item.purchase_orders.sequence_number} - Prov: ${item.purchase_orders.suppliers?.name || 'Varios'}`,
                                type: 'purchase_order',
                                url: `/purchase-orders/${item.purchase_orders.id}`
                            });
                        }
                    });
                }

                // C. Service Order Materials
                const { data: soMaterials } = await supabase
                    .from('service_order_materials')
                    .select('service_order_id, service_orders(id, sequence_number, equipment_name)')
                    .in('material_id', materialIds)
                    .limit(2);

                if (soMaterials) {
                    (soMaterials as unknown as Array<{ service_orders?: { id: string; sequence_number?: number | null; equipment_name?: string | null } | null }>).forEach((item) => {
                        if (item.service_orders && !results.some(r => r.id === item.service_orders?.id)) {
                            results.push({
                                id: item.service_orders.id,
                                title: `OS vinculada a material`,
                                subtitle: `OS #${item.service_orders.sequence_number} - ${item.service_orders.equipment_name}`,
                                type: 'service_order',
                                url: `/service-orders/${item.service_orders.id}`
                            });
                        }
                    });
                }
            } else {
                // Documents containing the text in descriptions (only if query is descriptive)
                if (query.length > 4) {
                    // A. Quote Request Items by Description
                    const { data: qrItemsDesc } = await supabase
                        .from('quote_request_items')
                        .select('request_id, quote_requests(id, suppliers(name))')
                        .ilike('description', searchTerm)
                        .limit(2);

                    if (qrItemsDesc) {
                        (qrItemsDesc as unknown as Array<{ quote_requests?: { id: string; suppliers?: { name?: string | null } | null } | null }>).forEach((item) => {
                            if (item.quote_requests && !results.some(r => r.id === item.quote_requests?.id)) {
                                results.push({
                                    id: item.quote_requests.id,
                                    title: `SC con ítem: "${query}"`,
                                    subtitle: `ID: ${item.quote_requests.id.substring(0, 8)} - Prov: ${item.quote_requests.suppliers?.name || 'Varios'}`,
                                    type: 'quote_request',
                                    url: `/quote-requests/${item.quote_requests.id}`
                                });
                            }
                        });
                    }

                    // B. Purchase Order Items by Description
                    const { data: poItemsDesc } = await supabase
                        .from('purchase_order_items')
                        .select('order_id, purchase_orders(id, sequence_number, suppliers(name))')
                        .ilike('description', searchTerm)
                        .limit(2);

                    if (poItemsDesc) {
                        (poItemsDesc as unknown as Array<{ purchase_orders?: { id: string; sequence_number?: number | null; suppliers?: { name?: string | null } | null } | null }>).forEach((item) => {
                            if (item.purchase_orders && !results.some(r => r.id === item.purchase_orders?.id)) {
                                results.push({
                                    id: item.purchase_orders.id,
                                    title: `OC con ítem: "${query}"`,
                                    subtitle: `OC #${item.purchase_orders.sequence_number} - Prov: ${item.purchase_orders.suppliers?.name || 'Varios'}`,
                                    type: 'purchase_order',
                                    url: `/purchase-orders/${item.purchase_orders.id}`
                                });
                            }
                        });
                    }

                    // C. Service Order Items by Description
                    const { data: soItemsDesc } = await supabase
                        .from('service_order_items')
                        .select('order_id, service_orders(id, sequence_number, equipment_name)')
                        .ilike('description', searchTerm)
                        .limit(2);

                    if (soItemsDesc) {
                        (soItemsDesc as unknown as Array<{ service_orders?: { id: string; sequence_number?: number | null; equipment_name?: string | null } | null }>).forEach((item) => {
                            if (item.service_orders && !results.some(r => r.id === item.service_orders?.id)) {
                                results.push({
                                    id: item.service_orders.id,
                                    title: `OS con servicio: "${query}"`,
                                    subtitle: `OS #${item.service_orders.sequence_number} - ${item.service_orders.equipment_name}`,
                                    type: 'service_order',
                                    url: `/service-orders/${item.service_orders.id}`
                                });
                            }
                        });
                    }
                }
            }

            // 3. Search Purchase Orders
            const isNumeric = !isNaN(Number(query)) && query.length > 0;
            interface PoSearchRow { id: string; sequence_number?: number | null; suppliers?: { name?: string | null } | null }
            let poResults: PoSearchRow[] = [];

            if (isNumeric) {
                const numQuery = Number(query);
                const { data } = await supabase
                    .from('purchase_orders')
                    .select('id, sequence_number, suppliers(name)')
                    .eq('sequence_number', numQuery)
                    .limit(5);
                if (data) poResults = data as unknown as PoSearchRow[];
            } else if (query.length >= 3) {
                // Search POs by supplier name with inner join to enforce filtering
                const { data } = await supabase
                    .from('purchase_orders')
                    .select('id, sequence_number, suppliers!inner(name)')
                    .ilike('suppliers.name', searchTerm)
                    .limit(5);
                if (data) poResults = data as unknown as PoSearchRow[];
            }

            if (poResults.length > 0) {
                poResults.forEach((po) => {
                    if (!results.some(r => r.id === po.id)) {
                        results.push({
                            id: po.id,
                            title: `Orden de Compra #${po.sequence_number}`,
                            subtitle: `Proveedor: ${po.suppliers?.name || 'Varios'}`,
                            type: 'purchase_order',
                            url: `/purchase-orders/${po.id}`
                        });
                    }
                });
            }

            // 4. Search Service Orders (by sequence or equipment/supplier)
            interface SoSearchRow { id: string; sequence_number?: number | null; equipment_name?: string | null; service_type?: string | null; suppliers?: { name?: string | null } | null }
            let soResults: SoSearchRow[] = [];

            if (isNumeric) {
                const numQuery = Number(query);
                const { data } = await supabase
                    .from('service_orders')
                    .select('id, sequence_number, equipment_name, service_type, suppliers(name)')
                    .eq('sequence_number', numQuery)
                    .limit(5);
                if (data) soResults = data as unknown as SoSearchRow[];
            } else if (query.length >= 3) {
                // Query 1: search by own fields (equipment_name, service_type)
                const { data: soByFields } = await supabase
                    .from('service_orders')
                    .select('id, sequence_number, equipment_name, service_type, suppliers(name)')
                    .or(`equipment_name.ilike.${searchTerm},service_type.ilike.${searchTerm}`)
                    .limit(5);

                // Query 2: search by supplier name via inner join (separate filter — PostgREST requirement)
                const { data: soBySupplier } = await supabase
                    .from('service_orders')
                    .select('id, sequence_number, equipment_name, service_type, suppliers!inner(name)')
                    .ilike('suppliers.name', searchTerm)
                    .limit(5);

                // Merge deduplicating by id
                const seen = new Set<string>();
                for (const row of [...((soByFields ?? []) as unknown as SoSearchRow[]), ...((soBySupplier ?? []) as unknown as SoSearchRow[])]) {
                    if (!seen.has(row.id)) { seen.add(row.id); soResults.push(row); }
                }
            }

            if (soResults.length > 0) {
                soResults.forEach((so) => {
                    if (!results.some(r => r.id === so.id)) {
                        results.push({
                            id: so.id,
                            title: `Orden de Servicio #${so.sequence_number}`,
                            subtitle: `${so.service_type} - ${so.equipment_name}`,
                            type: 'service_order',
                            url: `/service-orders/${so.id}`
                        });
                    }
                });
            }

            // 5. Search Quote Requests
            if (query.length >= 3) {
                // Search SCs by supplier name (ID is UUID, so no partial text search on it)
                const { data: qrs } = await supabase
                    .from('quote_requests')
                    .select('id, suppliers!inner(name)')
                    .ilike('suppliers.name', searchTerm)
                    .limit(5);

                if (qrs) {
                    (qrs as unknown as Array<{ id: string; suppliers?: { name?: string | null } | null }>).forEach((qr) => {
                        if (!results.some(r => r.id === qr.id)) {
                            results.push({
                                id: qr.id,
                                title: `Solicitud de Cotización (SC)`,
                                subtitle: `ID: ${qr.id.substring(0, 8)} - Proveedor: ${qr.suppliers?.name || 'Varios'}`,
                                type: 'quote_request',
                                url: `/quote-requests/${qr.id}`
                            });
                        }
                    });
                }
            }

            return results;
        } catch (error) {
            console.error('Error in unifiedSearch:', error);
            return results;
        }
    }
};
