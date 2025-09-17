// src/utils/execQuery.ts
import { influxConnection } from '../database/influxdb';

export async function execQuery(query: string): Promise<any[]> {
    const queryApi = influxConnection.getQueryApi();
    const rows: any[] = [];
    await new Promise<void>((resolve, reject) => {
        queryApi.queryRows(query, {
            next(row, meta) {
                rows.push(meta.toObject(row));
            }, // void!
            error(err) {
                reject(err);
            },
            complete() {
                resolve();
            },
        });
    });
    return rows;
}
