import { Request, Response } from 'express';
export declare class GisController {
    getMapData(req: Request, res: Response): Promise<void>;
    getHotspots(req: Request, res: Response): Promise<void>;
    getSpillover(req: Request, res: Response): Promise<void>;
    getRoutes(req: Request, res: Response): Promise<void>;
    getForecasts(req: Request, res: Response): Promise<void>;
    getPoliceStations(req: Request, res: Response): Promise<void>;
    getMetroStations(req: Request, res: Response): Promise<void>;
    getJunctions(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=gis.controller.d.ts.map