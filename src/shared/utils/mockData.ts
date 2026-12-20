// Mock data stub - replace with Supabase queries
import type {
  Deal,
  Listing,
  Message,
  Notification,
  Offer,
  Product,
  Subscription,
  TransportQuote,
  TransportRequest,
  User,
} from '@/types'

export const mockData = {
  listings: [],
  offers: [],
  users: [],
  notifications: [],
  transportRequests: [],
  transportQuotes: [],
  deals: [],
  messages: [],
  products: [],
  subscriptions: [],
  ficaVerifications: []
};

// Export individual mock data arrays for backward compatibility
export const mockUsers: User[] = [
  {
    id: '1',
    email: 'farmer@example.com',
    name: 'John Farmer',
    role: 'seller' as const,
    capabilities: ['sell'] as const,
    company: 'Green Valley Farm',
    location: 'Free State, South Africa',
    phone: '+27 82 123 4567',
    isVerified: true,
    subscriptionStatus: 'active' as const,
    ficaStatus: 'verified' as const,
    ficaDocuments: {},
    rating: 4.8,
    totalDeals: 45,
    totalTransactions: 67,
    reputationScore: 95,
    businessType: 'individual' as const,
    createdAt: new Date('2023-01-15'),
    updatedAt: new Date('2024-01-15'),
  }
];

export const mockListings: Listing[] = [
  {
    id: '1',
    sellerId: '1',
    seller: mockUsers[0]!,
    product: {
      id: '1',
      name: 'Premium Maize',
      category: 'grain' as const,
      subcategory: 'maize',
      description: 'High-quality maize grain',
      specifications: { moisture: '12%', protein: '8.5%' },
      unit: 'ton' as const,
      minQuantity: 10,
      maxQuantity: 100,
    },
    title: 'Premium Maize - Grade A',
    description: 'High-quality maize grain from Free State. Perfect for feed production.',
    price: 4500,
    currency: 'ZAR' as const,
    quantity: 50,
    availableQuantity: 50,
    location: 'Free State, South Africa',
    images: ['https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800'],
    isActive: true,
    deliveryOptions: {
      exFarm: true,
      delivered: true,
    },
    qualityGrade: 'A' as const,
    specifications: { moisture: '12%', protein: '8.5%' },
    certificates: ['SGS Quality Certificate'],
    mapVisibility: true,
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
  },
  {
    id: '2',
    sellerId: '1',
    seller: mockUsers[0]!,
    product: {
      id: '2',
      name: 'Wheat Grain',
      category: 'grain' as const,
      subcategory: 'wheat',
      description: 'Premium wheat grain',
      specifications: { moisture: '11%', protein: '12%' },
      unit: 'ton' as const,
      minQuantity: 5,
      maxQuantity: 50,
    },
    title: 'Premium Wheat - Grade A',
    description: 'High-quality wheat grain suitable for milling and baking.',
    price: 5200,
    currency: 'ZAR' as const,
    quantity: 25,
    availableQuantity: 25,
    location: 'Western Cape, South Africa',
    images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'],
    isActive: true,
    deliveryOptions: {
      exFarm: true,
      delivered: false,
    },
    qualityGrade: 'A' as const,
    specifications: { moisture: '11%', protein: '12%' },
    certificates: ['Quality Certificate'],
    mapVisibility: true,
    createdAt: new Date('2024-01-14'),
    updatedAt: new Date('2024-01-14'),
  }
];
export const mockOffers: Offer[] = [];
export const mockDeals: Deal[] = [];
export const mockNotifications: Notification[] = [];
export const mockTransportRequests: TransportRequest[] = [];
export const mockTransportQuotes: TransportQuote[] = [];
export const mockBackloadListings = [];
export const mockDashboardMetrics = [];
export const mockMarketDepth = [];
export const mockChatMessages: { receiverId: string; senderId: string; [key: string]: unknown }[] = [];
export const mockInvoices: { sellerId: string; [key: string]: unknown }[] = [];
export const mockSubscriptions: Subscription[] = [];

// Export mock functions for backward compatibility.
// These are placeholders that return empty results; the real data comes from
// Supabase. Signatures accept arguments so callers stay type-safe.
export const authenticateUser = (_email?: string, _password?: string): User | null => null;
export const createUser = (_user?: Partial<User>): User | null => null;
export const updateUser = (_id?: string, _updates?: Partial<User>): User | null => null;
export const deleteUser = (_id?: string): boolean => false;
export const getUserById = (_id?: string): User | null => null;
export const getUserByEmail = (_email?: string): User | null => null;
export const getListingById = (_id?: string): Listing | null => null;
export const getOffersByListingId = (_listingId?: string): Offer[] => [];
export const getOffersByUserId = (_userId?: string): Offer[] => [];
export const getListingsBySellerId = (_sellerId?: string): Listing[] => [];
export const getDealsByUserId = (_userId?: string): Deal[] => [];
export const getNotificationsByUserId = (_userId?: string): Notification[] => [];
export const getTransportRequestsByUserId = (_userId?: string): TransportRequest[] => [];
export const getTransportQuotesByTransporterId = (_transporterId?: string): TransportQuote[] => [];
export const getListingsByCategory = (_category?: string): Listing[] => [];
export const getListingsByLocation = (_location?: string): Listing[] => [];
