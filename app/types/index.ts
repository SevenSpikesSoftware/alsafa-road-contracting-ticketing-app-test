export interface IUser {
  _id: string;
  id?: string;
  name: string;
  email: string;
  password?: string;
  role: "user" | "engineer" | "admin";
  department?: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserFormData {
  name: string;
  email: string;
  password: string;
  role: "user" | "engineer" | "admin";
}

export interface ITicket {
  _id: string;
  title: string;
  description: string;
  category: string;
  priority: number;
  progress: number;
  status: "Not Started" | "In Progress" | "Completed";
  country: string;
  location: string;
  createdBy: IUser | string;
  assignedTo?: IUser | string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface TicketFormData {
  title: string;
  description: string;
  category: string;
  priority: number;
  progress: number;
  status: string;
  country: string;
  location: string;
}

export type AssetCategory =
  | "CONSTRUCTION_EQUIPMENT"
  | "VEHICLES"
  | "IT_EQUIPMENT"
  | "OFFICE_FURNITURE"
  | "TOOLS"
  | "MACHINERY"
  | "SAFETY_EQUIPMENT"
  | "ELECTRICAL_EQUIPMENT"
  | "OTHER";

export type AssetStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "UNDER_MAINTENANCE"
  | "DISPOSED"
  | "LOST"
  | "DAMAGED"
  | "ON_LOAN"
  | "RETIRED";

export type Department =
  | "ADMINISTRATION"
  | "ENGINEERING"
  | "OPERATIONS"
  | "FINANCE"
  | "HR"
  | "IT"
  | "PROCUREMENT"
  | "PROJECT_MANAGEMENT"
  | "QUALITY_CONTROL"
  | "SAFETY"
  | "MAINTENANCE";

export interface IAsset {
  _id: string;
  assetNumber: string;
  /** Company tag from the IT register, e.g. SRC/IT/L/001 */
  assetTag?: string;
  secondaryAssetTag?: string;
  category: AssetCategory;
  subCategory?: string;
  requisitionNo: string;
  lpo: string;
  assetStatus: AssetStatus;
  assetPrice: number | null;
  comments?: string;
  isAssigned: boolean;
  /** Who has it, as written in the register (may have no app account) */
  holderName?: string;
  holderEmployeeCode?: string;
  imei?: string;
  processor?: string;
  storage?: string;
  memory?: string;
  ipAddress?: string;
  simNumber?: string;
  ownership?: "OWNED" | "LEASED";
  suppliedVia?: string;
  assignedTo?: IUser | string;
  assignedDate?: Date;
  assignedBy?: IUser | string;
  brand?: string;
  assetModel?: string;
  serialNumber?: string;
  purchaseDate?: Date;
  warrantyExpiry?: Date;
  location: string;
  department: Department;
  depreciationRate: number;
  currentValue: number | null;
  createdBy: IUser | string;
  lastUpdatedBy?: IUser | string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AssetFormData {
  category: AssetCategory | "";
  subCategory: string;
  requisitionNo: string;
  lpo: string;
  assetStatus: AssetStatus;
  assetPrice: string;
  comments: string;
  isAssigned: boolean;
  assignedTo: string;
  brand: string;
  assetModel: string;
  serialNumber: string;
  purchaseDate: string;
  warrantyExpiry: string;
  location: string;
  department: Department;
  depreciationRate: string;
}

export interface ApiResponse<T = any> {
  message: string;
  data?: T;
  error?: string;
}

export interface TicketResponse extends ApiResponse {
  ticket?: ITicket;
  tickets?: ITicket[];
  foundTicket?: ITicket;
}

export interface AssetResponse extends ApiResponse {
  asset?: IAsset;
  assets?: IAsset[];
}

export interface AuthResponse extends ApiResponse {
  user?: IUser;
  token?: string;
}

export interface IRequisitionItem {
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  specifications: string;
}

export interface IRequisition {
  _id: string;
  requisitionNumber: string;
  lpoNumber?: string;
  requestedBy?: {
    _id: string;
    name: string;
  };
  staffName?: string;
  department: string;
  category: string;
  subCategory?: string;
  items: IRequisitionItem[];
  totalAmount: number;
  status:
    | "DRAFT"
    | "SUBMITTED"
    | "PENDING_SUPERVISOR_APPROVAL"
    | "PENDING_MANAGER_APPROVAL"
    | "APPROVED"
    | "REJECTED"
    | "COMPLETED";
  priority: "LOW" | "NORMAL" | "HIGH" | "URGENT" | "EMERGENCY";
  office: string;
  justification: string;
  requiredDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface TicketCardProps {
  ticket: ITicket;
}

export interface AssetFormProps {
  asset: Partial<IAsset> & { _id: string };
}

export interface TicketFormProps {
  ticket: Partial<ITicket> & { _id: string };
}

export interface RequisitionFormProps {
  requisition: Partial<IRequisition> & { _id: string };
}

export interface AuthContextType {
  user: IUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  hasRole: (requiredRole: string) => boolean;
  canApprove: (ticket?: Partial<ITicket>) => boolean;
  canEditTicket: (ticket: ITicket) => boolean;
  canDeleteTicket: (ticket: ITicket) => boolean;
}

export interface NextApiRequestWithUser extends Request {
  user: IUser;
}

export type FormEvent = React.FormEvent<HTMLFormElement>;
export type ChangeEvent = React.ChangeEvent<
  HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
>;
export type MouseEvent = React.MouseEvent<HTMLButtonElement>;
