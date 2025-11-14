// API service for handling tickets
class TicketService {
  static async createTicket(formData) {
    try {
      const response = await fetch("/api/Tickets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ formData }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create ticket");
      }

      return await response.json();
    } catch (error) {
      console.error("Error creating ticket:", error);
      throw error;
    }
  }

  static async updateTicket(id, formData) {
    try {
      const response = await fetch(`/api/Tickets/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ formData }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update ticket");
      }

      return await response.json();
    } catch (error) {
      console.error("Error updating ticket:", error);
      throw error;
    }
  }

  static async deleteTicket(id) {
    try {
      const response = await fetch(`/api/Tickets/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete ticket");
      }

      return await response.json();
    } catch (error) {
      console.error("Error deleting ticket:", error);
      throw error;
    }
  }

  static async getTicket(id) {
    try {
      const response = await fetch(`/api/Tickets/${id}`, {
        method: "GET",
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to get ticket");
      }

      return await response.json();
    } catch (error) {
      console.error("Error getting ticket:", error);
      throw error;
    }
  }

  static async getAllTickets() {
    try {
      const response = await fetch("/api/Tickets", {
        method: "GET",
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to get tickets");
      }

      return await response.json();
    } catch (error) {
      console.error("Error getting tickets:", error);
      throw error;
    }
  }
}

export default TicketService;
