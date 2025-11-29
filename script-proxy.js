class BusinessSearcher {
    constructor() {
        this.form = document.getElementById('searchForm');
        this.businessTypeInput = document.getElementById('businessType');
        this.locationInput = document.getElementById('location');
        this.searchBtn = document.getElementById('searchBtn');
        this.loading = document.getElementById('loading');
        this.results = document.getElementById('results');
        
        this.initEventListeners();
    }

    initEventListeners() {
        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.searchBusinesses();
        });
    }

    async searchBusinesses() {
        const businessType = this.businessTypeInput.value.trim();
        const location = this.locationInput.value.trim();

        if (!businessType || !location) {
            this.showError('Por favor, completa todos los campos');
            return;
        }

        this.showLoading(true);
        this.clearResults();

        try {
            const query = `${businessType} en ${location}`;
            const businesses = await this.findPlaces(query);
            const businessesWithoutWebsite = await this.filterBusinessesWithoutWebsite(businesses);
            
            this.displayResults(businessesWithoutWebsite);
        } catch (error) {
            this.showError('Error al buscar negocios: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }

    async findPlaces(query) {
        const response = await fetch(`/api/places/textsearch?query=${encodeURIComponent(query)}`);
        const data = await response.json();

        if (data.status !== 'OK') {
            throw new Error(`Error de API: ${data.status}`);
        }

        return data.results || [];
    }

    async filterBusinessesWithoutWebsite(businesses) {
        const businessesWithoutWebsite = [];

        for (const business of businesses.slice(0, 20)) {
            try {
                const details = await this.getPlaceDetails(business.place_id);
                
                if (!details.website) {
                    businessesWithoutWebsite.push({
                        ...business,
                        details: details
                    });
                }
            } catch (error) {
                console.error('Error obteniendo detalles:', error);
            }
        }

        return businessesWithoutWebsite;
    }

    async getPlaceDetails(placeId) {
        const response = await fetch(`/api/places/details?place_id=${placeId}`);
        const data = await response.json();

        if (data.status !== 'OK') {
            throw new Error(`Error obteniendo detalles: ${data.status}`);
        }

        return data.result;
    }

    displayResults(businesses) {
        if (businesses.length === 0) {
            this.results.innerHTML = '<div class="no-results">No se encontraron negocios sin página web en esta búsqueda.</div>';
            return;
        }

        const html = businesses.map(business => this.createBusinessCard(business)).join('');
        this.results.innerHTML = `
            <h2>Negocios encontrados sin página web (${businesses.length})</h2>
            ${html}
        `;
    }

    createBusinessCard(business) {
        const rating = business.details.rating ? `⭐ ${business.details.rating}/5` : 'Sin calificación';
        const phone = business.details.formatted_phone_number || 'Teléfono no disponible';
        const address = business.details.formatted_address || business.formatted_address;
        
        return `
            <div class="business-card">
                <div class="business-name">${business.details.name || business.name}</div>
                <div class="business-address">📍 ${address}</div>
                <div class="business-rating">${rating}</div>
                <div>📞 ${phone}</div>
                <div class="no-website">❌ Sin página web</div>
            </div>
        `;
    }

    showLoading(show) {
        this.loading.classList.toggle('hidden', !show);
        this.searchBtn.disabled = show;
        this.searchBtn.textContent = show ? 'Buscando...' : 'Buscar negocios';
    }

    clearResults() {
        this.results.innerHTML = '';
    }

    showError(message) {
        this.results.innerHTML = `<div class="error">${message}</div>`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new BusinessSearcher();
});