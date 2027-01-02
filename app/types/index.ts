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
  locationId: string | null;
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

/** A type of asset (Laptop, Phone...) and which fields it asks for. */
export interface IAssetType {
  _id: string;
  name: string;
  category: AssetCategory;
  active: boolean;
  sortOrder: number;
  /** Database column -> rule; missing columns use the default in assetFields.ts */
  fieldRules: Record<string, "hidden" | "optional" | "required">;
  assetCount: number;
}

export interface IAsset {
  _id: string;
  assetNumber: string;
  /** Company tag from the IT register, e.g. SRC/IT/L/001 */
  assetTag?: string;
  secondaryAssetTag?: string;
  category: AssetCategory;
  /** The type's name, kept in step with assetTypeId by the database */
  subCategory?: string;
  assetTypeId?: string | null;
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
  /** The holder's record in the staff directory, when linked */
  employeeId?: string | null;
  assignedTo?: IUser | string;
  assignedDate?: Date;
  assignedBy?: IUser | string;
  brand?: string;
  assetModel?: string;
  serialNumber?: string;
  purchaseDate?: Date;
  warrantyExpiry?: Date;
  location: string;
  locationId: string | null;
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

/** A person (or team) in the staff directory. Most have no app login. */
export interface IEmployee {
  _id: string;
  employeeCode: string;
  fullName: string;
  otherNames: string[];
  designation: string;
  location: string;
  locationId: string | null;
  /** A team, consultant, client or store rather than one person */
  isShared: boolean;
  profileId: string | null;
  loginName?: string;
  loginEmail?: string;
  active: boolean;
  notes: string;
  assetCount: number;
  licenceCount: number;
  createdAt: string;
  updatedAt: string;
}

/** One stretch of time an asset spent with a holder, or in the store. */
export interface IAssetMove {
  _id: string;
  assetId: string;
  holderName: string;
  employeeCode: string;
  employeeId: string | null;
  location: string;
  locationId: string | null;
  notes: string;
  startedOn: string | null;
  endedOn: string | null;
  isCurrent: boolean;
  /** Came from the imported register (which has no dates) */
  imported: boolean;
  recordedBy?: { _id: string; name: string } | string;
  createdAt: string;
  asset?: Pick<IAsset, "_id" | "assetNumber" | "assetTag" | "brand" | "assetModel" | "subCategory" | "category">;
}

export interface ISoftwareLicence {
  _id: string;
  softwareName: string;
  vendor: string;
  issuedOn: string | null;
  assetTag: string;
  assetId: string | null;
}

export interface OverviewGroup {
  key: string;
  count: number;
  in_use: number;
  book_value?: number;
}

export interface AssetOverview {
  generated_at: string;
  totals: {
    assets: number;
    in_service: number;
    in_use: number;
    in_store: number;
    priced: number;
    unpriced: number;
    cost: number;
    book_value: number;
    with_warranty: number;
    warranty_expired: number;
    warranty_30: number;
    warranty_90: number;
    needs_attention: number;
    no_site: number;
  };
  by_category: OverviewGroup[];
  by_status: OverviewGroup[];
  by_department: OverviewGroup[];
  by_type: OverviewGroup[];
  by_site: OverviewGroup[];
  warranty_soon: Array<{
    id: string;
    asset_number: string;
    asset_tag: string | null;
    brand: string | null;
    asset_model: string | null;
    sub_category: string | null;
    category: AssetCategory;
    holder_name: string | null;
    location: string | null;
    warranty_expiry: string;
  }>;
  recent_moves: Array<{
    id: string;
    asset_id: string;
    asset_number: string;
    asset_tag: string | null;
    brand: string | null;
    asset_model: string | null;
    sub_category: string | null;
    category: AssetCategory;
    holder_name: string | null;
    employee_id: string | null;
    location: string | null;
    started_on: string | null;
    created_at: string;
  }>;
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
  officeLocationId: string | null;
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
