import { InfluxDB, WriteApi, QueryApi } from '@influxdata/influxdb-client';
import dotenv from 'dotenv';

// Загружаем переменные окружения
dotenv.config();

class InfluxDBConnection {
    private influxDB: InfluxDB;
    private writeApi: WriteApi;
    private queryApi: QueryApi;

    constructor() {
        console.log('InfluxDB URL:', process.env.INFLUXDB_URL);
        console.log('InfluxDB ORG:', process.env.INFLUXDB_ORG);
        console.log('InfluxDB BUCKET:', process.env.INFLUXDB_BUCKET);

        this.influxDB = new InfluxDB({
            url: process.env.INFLUXDB_URL || 'http://localhost:8086',
            token: process.env.INFLUXDB_TOKEN || '',
        });

        this.writeApi = this.influxDB.getWriteApi(
            process.env.INFLUXDB_ORG || 'my-org',
            process.env.INFLUXDB_BUCKET || 'my-bucket',
        );

        this.queryApi = this.influxDB.getQueryApi(
            process.env.INFLUXDB_ORG || 'my-org',
        );
    }

    getWriteApi(): WriteApi {
        return this.writeApi;
    }

    getQueryApi(): QueryApi {
        return this.queryApi;
    }

    async close(): Promise<void> {
        await this.writeApi.close();
    }
}

export const influxConnection = new InfluxDBConnection();
