import { createClient, SupabaseClient } from '@supabase/supabase-js'
import type {
  Listing,
  Message,
  Notification,
  Offer,
  Product,
  User,
} from '@/types'

// Lazy initialization singleton pattern
// This allows the client to be initialized when first accessed, not at module evaluation time
let supabaseClientInstance: SupabaseClient | null = null
let supabaseAdminClientInstance: SupabaseClient | null = null

function initializeSupabaseClient(): SupabaseClient {

  if (supabaseClientInstance) {
    return supabaseClientInstance
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anon) {
    const errorMessage = `
❌ Missing Supabase environment variables!

Required environment variables:
  - NEXT_PUBLIC_SUPABASE_URL
  - NEXT_PUBLIC_SUPABASE_ANON_KEY

To fix this:
1. Ensure .env.local file exists in the project root
2. Add your Supabase credentials:
   
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

3. Get your credentials from: https://supabase.com/dashboard → Your Project → Settings → API
4. Restart your dev server: npm run dev

See SUPABASE_SETUP_GUIDE.md for detailed instructions.
    `.trim()
    
    console.error(errorMessage)
    throw new Error('Supabase environment variables are required. See console for setup instructions.')
  }


  supabaseClientInstance = createClient(url, anon)
  return supabaseClientInstance
}

function initializeSupabaseAdminClient(): SupabaseClient | null {
  if (typeof window !== 'undefined') {
    return null // Admin client only available server-side
  }

  if (supabaseAdminClientInstance) {
    return supabaseAdminClientInstance
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-service-key'

  if (!url) {
    console.warn('NEXT_PUBLIC_SUPABASE_URL not available for admin client')
    return null
  }

  supabaseAdminClientInstance = createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })

  return supabaseAdminClientInstance
}

// Create a proxy object that lazily initializes the client on first property access
// This maintains backward compatibility while allowing lazy initialization
const createLazySupabaseClient = (): SupabaseClient => {
  return new Proxy({} as SupabaseClient, {
    get(target, prop) {
      const client = initializeSupabaseClient()
      const value = (client as any)[prop]
      // If it's a function, bind it to the client to maintain 'this' context
      if (typeof value === 'function') {
        return value.bind(client)
      }
      return value
    }
  }) as SupabaseClient
}

// Export the lazy client
export const supabase = createLazySupabaseClient()

// Admin client is initialized immediately (only used server-side)
export const supabaseAdmin = initializeSupabaseAdminClient()

// Export service classes for backward compatibility
export class SupabaseDatabaseService {
  constructor() {
    // Stub implementation
  }

  static async getListings(options: { includeExpired?: boolean } = {}) {
    try {
      // Query with user join to get real seller data
      const { data, error } = await supabase
        .from('listings')
        .select(`
          *,
          users!listings_seller_id_fkey (
            id,
            name,
            email,
            role,
            company,
            location,
            phone,
            is_verified,
            subscription_status,
            fica_status,
            rating,
            total_deals,
            total_transactions,
            reputation_score,
            business_type,
            created_at,
            updated_at
          )
        `)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
      
      if (error) {
        console.error('Error fetching listings:', error)
        return { data: [], error }
      }
      
      
      if (!data || data.length === 0) {
        return { data: [], error: null }
      }

      // Hide listings past their expiry date from public browsing.
      // A listing with no expires_at is treated as still valid.
      const now = Date.now()
      const visibleListings = options.includeExpired
        ? data
        : data.filter((listing: any) => {
            if (!listing.expires_at) return true
            const expiry = new Date(listing.expires_at).getTime()
            return Number.isNaN(expiry) || expiry >= now
          })

      if (visibleListings.length === 0) {
        return { data: [], error: null }
      }
      
      
      // Transform data to match frontend expectations
      const transformedData = visibleListings.map(listing => ({
        id: listing.id,
        title: listing.title,
        description: listing.description,
        price: listing.price,
        quantity: listing.quantity,
        location: listing.location,
        images: listing.images || [],
        videos: listing.videos || [],
        isActive: listing.is_active,
        qualityGrade: listing.quality_grade,
        specifications: listing.specifications || {},
        deliveryOptions: listing.delivery_options || {},
        paymentTerms: listing.payment_terms,
        certificates: listing.certificates || [],
        labResults: listing.lab_results || [],
        createdAt: new Date(listing.created_at),
        updatedAt: new Date(listing.updated_at),
        expiresAt: listing.expires_at ? new Date(listing.expires_at) : null,
        // Real seller data from database
        seller: listing.users ? {
          id: listing.users.id,
          name: listing.users.name,
          email: listing.users.email,
          isVerified: listing.users.is_verified || true,
          location: listing.users.location || listing.location,
          company: listing.users.company || 'Farm',
          phone: listing.users.phone || '+27123456789',
          rating: listing.users.rating || 4.5,
          totalDeals: listing.users.total_deals || 0,
          totalTransactions: listing.users.total_transactions || 0,
          reputationScore: listing.users.reputation_score || 85,
          businessType: listing.users.business_type || 'farm',
          subscriptionStatus: listing.users.subscription_status || 'farmer',
          ficaStatus: listing.users.fica_status || 'pending'
        } : {
          id: listing.seller_id,
          name: 'Unknown Seller',
          email: 'unknown@farm.com',
          isVerified: false,
          location: listing.location,
          company: 'Farm',
          phone: '+27123456789',
          rating: 0,
          totalDeals: 0,
          totalTransactions: 0,
          reputationScore: 0,
          businessType: 'farm',
          subscriptionStatus: 'farmer',
          ficaStatus: 'pending'
        },
        product: {
          id: listing.product_id,
          name: listing.title,
          category: 'grain',
          subcategory: 'feed',
          description: listing.description,
          specifications: listing.specifications || {},
          unit: 'ton',
          minQuantity: 1,
          maxQuantity: listing.quantity
        }
      }))
      
      
      return { data: transformedData, error: null }
      
    } catch (error) {
      console.error('Error in getListings:', error)
      return { data: [], error }
    }
  }

  static async getListingById(id: string) {
    try {
      const { data, error } = await supabase
        .from('listings')
        .select(`
          *,
          users!listings_seller_id_fkey (
            id,
            name,
            email,
            role,
            company,
            location,
            phone,
            is_verified,
            subscription_status,
            fica_status,
            rating,
            total_deals,
            total_transactions,
            reputation_score,
            business_type,
            created_at,
            updated_at
          )
        `)
        .eq('id', id)
        .eq('is_active', true)
        .single()

      
      if (error) {
        console.error('Error fetching listing by ID:', error)
        return { data: null, error }
      }
      
      if (!data) {
        return { data: null, error: null }
      }
      
      
      // Transform data to match frontend expectations
      const transformedData = {
        id: data.id,
        title: data.title,
        description: data.description,
        price: data.price,
        quantity: data.quantity,
        location: data.location,
        images: data.images || [],
        videos: data.videos || [],
        isActive: data.is_active,
        qualityGrade: data.quality_grade,
        specifications: data.specifications || {},
        deliveryOptions: data.delivery_options || {},
        paymentTerms: data.payment_terms,
        certificates: data.certificates || [],
        labResults: data.lab_results || [],
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at),
        expiresAt: data.expires_at ? new Date(data.expires_at) : null,
        // Real seller data from database
        seller: data.users ? {
          id: data.users.id,
          name: data.users.name,
          email: data.users.email,
          isVerified: data.users.is_verified || true,
          location: data.users.location || data.location,
          company: data.users.company || 'Farm',
          phone: data.users.phone || '+27123456789',
          rating: data.users.rating || 4.5,
          totalDeals: data.users.total_deals || 0,
          totalTransactions: data.users.total_transactions || 0,
          reputationScore: data.users.reputation_score || 85,
          businessType: data.users.business_type || 'farm',
          subscriptionStatus: data.users.subscription_status || 'farmer',
          ficaStatus: data.users.fica_status || 'pending'
        } : {
          id: data.seller_id,
          name: 'Unknown Seller',
          email: 'unknown@farm.com',
          isVerified: false,
          location: data.location,
          company: 'Farm',
          phone: '+27123456789',
          rating: 0,
          totalDeals: 0,
          totalTransactions: 0,
          reputationScore: 0,
          businessType: 'farm',
          subscriptionStatus: 'farmer',
          ficaStatus: 'pending'
        },
        product: {
          id: data.product_id,
          name: data.title,
          category: 'grain',
          subcategory: 'feed',
          description: data.description,
          specifications: data.specifications || {},
          unit: 'ton',
          minQuantity: 1,
          maxQuantity: data.quantity
        }
      }
      
      return { data: transformedData, error: null }
      
    } catch (error) {
      console.error('Error in getListingById:', error)
      return { data: null, error }
    }
  }

  static async getOffers() {
    try {
      const { data, error } = await supabase
        .from('offers')
        .select(`
          *,
          users!offers_buyer_id_fkey (
            id,
            name,
            email,
            company,
            location,
            phone,
            is_verified,
            subscription_status,
            fica_status,
            rating,
            total_deals,
            total_transactions,
            reputation_score,
            business_type,
            created_at,
            updated_at
          ),
          listings!offers_listing_id_fkey (
            id,
            title,
            description,
            price,
            quantity,
            location
          )
        `)
        .order('created_at', { ascending: false })
      
      if (error) {
        console.error('Error fetching offers:', error)
      }
      
      // Transform the data to match frontend expectations
      const transformedData = (data || []).map(offer => ({
        ...offer,
        buyerId: offer.buyer_id, // Map buyer_id to buyerId
        listingId: offer.listing_id, // Map listing_id to listingId
        buyer: offer.users,
        listing: offer.listings,
        createdAt: new Date(offer.created_at),
        updatedAt: new Date(offer.updated_at),
        expiresAt: offer.expires_at ? new Date(offer.expires_at) : null
      }))
      
      return { data: transformedData, error }
    } catch (error) {
      console.error('Error fetching offers:', error)
      return { data: [], error }
    }
  }

  static async createOffer(offer: any) {
    try {
      console.log('🔍 createOffer called with:', offer)
      // Use snake_case to match incoming data from MakeOfferModal
      const { data, error } = await supabase
        .from('offers')
        .insert({
          listing_id: offer.listing_id,
          buyer_id: offer.buyer_id,
          seller_id: offer.seller_id,
          price: offer.price,
          quantity: offer.quantity,
          message: offer.message,
          delivery_type: offer.delivery_type,
          delivery_address: offer.delivery_address,
          terms: offer.terms || 'Standard terms apply',
          status: offer.status || 'pending',
          expires_at: offer.expires_at,
          is_negotiable: offer.is_negotiable !== false
        })
        .select()
        .single()
      
      if (error) {
        console.error('❌ Error creating offer:', error)
        console.error('❌ Error details:', JSON.stringify(error, null, 2))
        throw error
      }
      
      console.log('✅ Offer created successfully in database:', data)
      return data
    } catch (error) {
      console.error('Error in createOffer:', error)
      throw error
    }
  }

  static async updateOffer(id: string, updates: any) {
    // Stub implementation
    return { data: null, error: null }
  }

  static async deleteOffer(id: string) {
    // Stub implementation
    return { data: null, error: null }
  }

  // ---------------------------------------------------------------
  // Methods the store calls. They use the tables that already exist
  // in the database, with the same snake_case mapping as the methods
  // above.
  // ---------------------------------------------------------------

  static async updateUser(id: string, updates: Partial<User>) {
    try {
      const { data, error } = await supabase
        .from('users')
        .update({
          name: updates.name,
          company: updates.company,
          location: updates.location,
          phone: updates.phone,
          business_type: updates.businessType,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single()

      if (error) return null
      return data as unknown as User
    } catch (error) {
      console.error('Error updating user:', error)
      return null
    }
  }

  static async createListing(listing: Partial<Listing>) {
    try {
      const { data, error } = await supabase
        .from('listings')
        .insert([{
          seller_id: listing.sellerId,
          product_id: listing.product?.id ?? null,
          title: listing.title,
          description: listing.description,
          price: listing.price,
          currency: listing.currency ?? 'ZAR',
          quantity: listing.quantity,
          available_quantity: listing.availableQuantity ?? listing.quantity,
          location: listing.location,
          images: listing.images ?? [],
          videos: listing.videos ?? [],
          is_active: listing.isActive ?? true,
          expires_at: listing.expiresAt ?? null,
          delivery_options: listing.deliveryOptions ?? {},
          quality_grade: listing.qualityGrade,
          specifications: listing.specifications ?? {},
          payment_terms: listing.paymentTerms,
          certificates: listing.certificates ?? [],
          lab_results: listing.labResults ?? [],
        }])
        .select()
        .single()

      if (error) {
        console.error('Error creating listing:', error)
        return null
      }
      return data as unknown as Listing
    } catch (error) {
      console.error('Error creating listing:', error)
      return null
    }
  }

  static async updateListing(id: string, updates: Partial<Listing>) {
    try {
      const { data, error } = await supabase
        .from('listings')
        .update({
          title: updates.title,
          description: updates.description,
          price: updates.price,
          quantity: updates.quantity,
          available_quantity: updates.availableQuantity,
          location: updates.location,
          images: updates.images,
          is_active: updates.isActive,
          expires_at: updates.expiresAt,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single()

      if (error) {
        console.error('Error updating listing:', error)
        return null
      }
      return data as unknown as Listing
    } catch (error) {
      console.error('Error updating listing:', error)
      return null
    }
  }

  static async deleteListing(id: string) {
    try {
      // Soft delete keeps the row for deal history.
      const { error } = await supabase
        .from('listings')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('id', id)

      if (error) {
        console.error('Error deleting listing:', error)
        return false
      }
      return true
    } catch (error) {
      console.error('Error deleting listing:', error)
      return false
    }
  }

  static async getOfferById(id: string) {
    try {
      const { data, error } = await supabase
        .from('offers')
        .select(`
          *,
          users!offers_buyer_id_fkey (
            id, name, email, company, location, phone, is_verified,
            subscription_status, fica_status, rating, total_deals,
            total_transactions, reputation_score, business_type,
            created_at, updated_at
          ),
          listings!offers_listing_id_fkey (
            id, title, description, price, quantity, location
          )
        `)
        .eq('id', id)
        .single()

      if (error || !data) return null

      return {
        ...data,
        buyerId: data.buyer_id,
        listingId: data.listing_id,
        buyer: data.users,
        listing: data.listings,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at),
        expiresAt: data.expires_at ? new Date(data.expires_at) : null,
      } as unknown as Offer
    } catch (error) {
      console.error('Error fetching offer:', error)
      return null
    }
  }

  static async getMessages(offerId?: string) {
    try {
      let query = supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: true })

      if (offerId) {
        query = query.eq('offer_id', offerId)
      }

      const { data, error } = await query
      if (error) return { data: [], error }

      const messages = (data || []).map(message => ({
        ...message,
        offerId: message.offer_id,
        senderId: message.sender_id,
        receiverId: message.receiver_id,
        messageType: message.message_type,
        isRead: message.is_read,
        createdAt: new Date(message.created_at),
        updatedAt: new Date(message.updated_at),
      })) as unknown as Message[]

      return { data: messages, error: null }
    } catch (error) {
      console.error('Error fetching messages:', error)
      return { data: [], error }
    }
  }

  static async createMessage(message: Partial<Message>) {
    try {
      const { data, error } = await supabase
        .from('messages')
        .insert([{
          offer_id: message.offerId ?? null,
          sender_id: message.senderId,
          receiver_id: message.receiverId,
          message: message.message,
          message_type: message.messageType ?? 'text',
          is_read: message.isRead ?? false,
        }])
        .select()
        .single()

      if (error || !data) {
        console.error('Error creating message:', error)
        return null
      }
      return data as unknown as Message
    } catch (error) {
      console.error('Error creating message:', error)
      return null
    }
  }

  static async updateMessage(id: string, updates: Partial<Message>) {
    try {
      const { data, error } = await supabase
        .from('messages')
        .update({ is_read: updates.isRead })
        .eq('id', id)
        .select()
        .single()

      if (error || !data) return null
      return data as unknown as Message
    } catch (error) {
      console.error('Error updating message:', error)
      return null
    }
  }

  static async getNotifications(userId: string) {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) return { data: [], error }

      const notifications = (data || []).map(notification => ({
        ...notification,
        userId: notification.user_id,
        isRead: notification.is_read,
        createdAt: new Date(notification.created_at),
      })) as unknown as Notification[]

      return { data: notifications, error: null }
    } catch (error) {
      console.error('Error fetching notifications:', error)
      return { data: [], error }
    }
  }

  static async createNotification(notification: Partial<Notification>) {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .insert([{
          user_id: notification.userId,
          title: notification.title,
          message: notification.message,
          type: notification.type ?? 'info',
          is_read: notification.isRead ?? false,
        }])
        .select()
        .single()

      if (error || !data) {
        console.error('Error creating notification:', error)
        return null
      }
      return data as unknown as Notification
    } catch (error) {
      console.error('Error creating notification:', error)
      return null
    }
  }

  static async updateNotification(id: string, updates: Partial<Notification>) {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({ is_read: updates.isRead })
        .eq('id', id)
        .select()
        .single()

      if (error || !data) return null
      return data as unknown as Notification
    } catch (error) {
      console.error('Error updating notification:', error)
      return null
    }
  }

  static async deleteNotification(id: string) {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', id)

      if (error) return false
      return true
    } catch (error) {
      console.error('Error deleting notification:', error)
      return false
    }
  }

  static async getProducts() {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('name', { ascending: true })

      if (error) return { data: [], error }

      const products = (data || []).map(product => ({
        ...product,
        minQuantity: product.min_quantity,
        maxQuantity: product.max_quantity,
        createdAt: new Date(product.created_at),
        updatedAt: new Date(product.updated_at),
      })) as unknown as Product[]

      return { data: products, error: null }
    } catch (error) {
      console.error('Error fetching products:', error)
      return { data: [], error }
    }
  }

  static async getProductById(id: string) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single()

      if (error || !data) return null
      return data as unknown as Product
    } catch (error) {
      console.error('Error fetching product:', error)
      return null
    }
  }
}

export class SupabaseAuthService {
  constructor() {
    // Stub implementation
  }

  static async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser()
      
      if (error || !user) {
        return null
      }
      
      // Get full user profile from database
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('email', user.email)
        .single()
      
      if (profileError) {
        console.error('Profile lookup error:', profileError.message)
        return null
      }
      
      if (!profile) {
        return null
      }
      
      // Transform to match frontend User interface
      const transformedUser = {
        id: profile.id,
        email: profile.email,
        name: profile.name,
        role: profile.role,
        roles: [profile.role],
        capabilities: profile.capabilities && profile.capabilities.length > 0 ? profile.capabilities : (profile.role === 'seller' ? ['sell', 'buy'] : profile.role === 'buyer' ? ['buy'] : profile.role === 'transporter' ? ['transport'] : ['buy']),
        company: profile.company || '',
        location: profile.location || '',
        phone: profile.phone || '',
        avatar: profile.avatar || '',
        isVerified: profile.is_verified || false,
        subscriptionStatus: profile.subscription_status || 'free',
        ficaStatus: profile.fica_status || 'pending',
        ficaDocuments: profile.fica_documents || {},
        rating: profile.rating || 0,
        totalDeals: profile.total_deals || 0,
        totalTransactions: profile.total_transactions || 0,
        reputationScore: profile.reputation_score || 0,
        businessType: profile.business_type || 'individual',
        createdAt: new Date(profile.created_at),
        updatedAt: new Date(profile.updated_at)
      }
      
      return transformedUser
    } catch (error) {
      console.error('❌ getCurrentUser error:', error)
      return null
    }
  }

  static async signIn(email: string, password: string) {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (error) {
        return { user: null, error }
      }
      // Return the app profile, not the bare auth record, so the store gets
      // the same shape as getCurrentUser.
      const user = await SupabaseAuthService.getCurrentUser()
      return { user, error: null }
    } catch (error) {
      return { user: null, error }
    }
  }

  static async signOut() {
    try {
      const { error } = await supabase.auth.signOut()
      return { error }
    } catch (error) {
      return { error }
    }
  }

  static async signUp(email: string, password: string, userData?: any) {
    try {
      console.log('🔐 Signing up user:', email)
      console.log('📋 User data:', JSON.stringify(userData, null, 2))

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: userData || {}
        }
      })

      if (error) {
        console.error('❌ Supabase signup error:', error)
        console.error('Error details:', JSON.stringify(error, null, 2))
        return { 
          user: data?.user || null, 
          error: {
            message: error.message || 'Signup failed',
            status: error.status,
            code: error.name
          }
        }
      }

      // Check if user was created (even if email confirmation is required)
      if (data?.user) {
        console.log('✅ Supabase auth user created:', data.user.id)
        console.log('📧 Email confirmed:', !!data.user.email_confirmed_at)
        console.log('📧 Email:', data.user.email)
      } else {
        console.log('⚠️ No user returned (may need email confirmation)')
      }
      
      // Success - Supabase auth signup succeeded
      // Note: Database trigger may still fail, but auth user is created
      return { 
        user: data?.user || null, 
        error: null 
      }
    } catch (error: any) {
      console.error('❌ Signup exception:', error)
      console.error('Exception details:', JSON.stringify(error, null, 2))
      return { 
        user: null, 
        error: {
          message: error?.message || error?.toString() || 'Signup failed',
          code: error?.code || 'UNKNOWN'
        }
      }
    }
  }

  static async resendVerificationEmail(email: string) {
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
      })
      return { error }
    } catch (error) {
      return { error }
    }
  }

}

export class SupabaseStorageService {
  constructor() {
    // Stub implementation
  }

  static async uploadImages(files: File[], bucket: string): Promise<string[]> {
    try {
      const uploadPromises = files.map(async (file, index) => {
        const fileName = `${Date.now()}-${index}-${file.name}`
        const { data, error } = await supabase.storage
          .from(bucket)
          .upload(fileName, file)
        
        if (error) {
          console.error('Image upload error:', error)
          throw error
        }
        
        const { data: publicUrl } = supabase.storage
          .from(bucket)
          .getPublicUrl(fileName)
        
        return publicUrl.publicUrl
      })
      
      const urls = await Promise.all(uploadPromises)
      return urls
    } catch (error) {
      console.error('Image upload failed:', error)
      throw error
    }
  }

  static async uploadVideos(files: File[], bucket: string): Promise<string[]> {
    try {
      const uploadPromises = files.map(async (file, index) => {
        const fileName = `${Date.now()}-${index}-${file.name}`
        const { data, error } = await supabase.storage
          .from(bucket)
          .upload(fileName, file)
        
        if (error) {
          console.error('Video upload error:', error)
          throw error
        }
        
        const { data: publicUrl } = supabase.storage
          .from(bucket)
          .getPublicUrl(fileName)
        
        return publicUrl.publicUrl
      })
      
      const urls = await Promise.all(uploadPromises)
      return urls
    } catch (error) {
      console.error('Video upload failed:', error)
      throw error
    }
  }
}
