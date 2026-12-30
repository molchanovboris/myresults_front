export type EngineType = 'gasoline' | 'diesel' | 'hybrid' | 'electric';
export type Transmission = 'automatic' | 'robot' | 'cvt' | 'manual';
export type DriveType = 'rear' | 'front' | 'awd';

/** Машина в ответе бэка. Даты приходят строками ISO. */
export interface ApiCar {
  id: string;
  userId: string;
  vin: string | null;
  make: string;
  model: string;
  year: number | null;
  color: string | null;
  nickname: string | null;
  mileage: number | null;
  engineType: EngineType | null;
  transmission: Transmission | null;
  drive: DriveType | null;
  displacement: number | null;
  power: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CarListItem extends ApiCar {
  image: CarImage | null;
}

export interface CarListResponse {
  cars: CarListItem[];
}

export interface ApiCarPhoto {
  id: string;
  carId: string;
  caption: string | null;
  mimeType: string;
  size: number;
  originalName: string | null;
  url: string;
  createdAt: string;
  updatedAt: string;
}

export interface CarImage {
  url: string;
}

export interface CarDetailsResponse {
  car: ApiCar;
  image: CarImage | null;
}

export interface PhotoListResponse {
  photos: ApiCarPhoto[];
  count: number;
}

export interface PhotoResponse {
  photo: ApiCarPhoto;
}

export interface VinDecode {
  vin?: string;
  make?: string | null;
  model?: string | null;
  year?: number | null;
}

export interface CreateCarInput {
  make: string;
  model: string;
  vin?: string;
  year?: number;
  color?: string;
  nickname?: string;
  mileage: number;
  engineType: EngineType;
  transmission: Transmission;
  drive: DriveType;
  displacement: number;
  power: number;
}

export interface UpdateCarInput {
  color?: string | null;
  mileage?: number;
}

export interface CarResponse {
  car: ApiCar;
  image?: CarImage | null;
}

export type ServiceKind = 'maintenance' | 'repair';

export interface ApiServiceItem {
  id: string;
  serviceId: string;
  name: string;
  quantity: number;
  price: number;
  position: number;
  createdAt: string;
}

export interface ApiServiceInvoice {
  id: string;
  serviceId: string;
  url: string;
  mimeType: string;
  size: number;
  originalName: string | null;
  createdAt: string;
}

export interface ServiceItemInput {
  name: string;
  quantity: number;
  price: number;
}

export interface ApiService {
  id: string;
  carId: string;
  status: 'planned' | 'completed';
  kind: ServiceKind | null;
  title: string;
  mileage: number | null;
  recommendedMileage: number | null;
  laborCost: number | null;
  cost: number | null;
  workshop: string | null;
  category: string | null;
  notes: string | null;
  performedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items?: ApiServiceItem[];
  invoices?: ApiServiceInvoice[];
}

export interface ApiServiceSummary {
  id: string;
  status: 'planned' | 'completed';
  kind: ServiceKind | null;
  title: string;
  recommendedMileage: number | null;
  cost: number | null;
  mileage: number | null;
  performedAt: string | null;
  notes: string | null;
}

export interface ServiceListResponse {
  services: ApiServiceSummary[];
  totalCost: number;
  latestMileage: number | null;
}

export interface ServiceDetailsResponse {
  service: ApiService;
}

export interface AdviceRecommendation {
  title: string;
  recommendedMileage: number;
  reason: string;
}

export type AdviceHistoryItem =
  | { role: 'user'; content: string }
  | {
      role: 'assistant';
      content: string;
      recommendations: Pick<AdviceRecommendation, 'title' | 'recommendedMileage'>[];
    };

export interface CarAdviceInput {
  question: string;
  history: AdviceHistoryItem[];
}

export interface CarAdviceResponse {
  summary: string;
  recommendations: AdviceRecommendation[];
}

export interface CreateServicePlanInput {
  title: string;
  recommendedMileage: number;
  notes?: string | null;
}

export type UpdateServicePlanInput = Partial<CreateServicePlanInput>;

export interface ServicePlanBatchResponse {
  services: ApiService[];
}

export interface ServiceInvoiceResponse {
  invoice: ApiServiceInvoice;
}

export interface CreateServiceInput {
  kind: ServiceKind;
  mileage: number;
  laborCost: number;
  repair?: string;
  items: ServiceItemInput[];
}

export type CompleteServiceInput = Pick<CreateServiceInput, 'mileage' | 'laborCost' | 'items'>;

export interface InvoiceAttachment {
  uri: string;
  name: string;
  mimeType?: string;
}
