let map, service, geocoder;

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
            const locationCoords = await this.getLocationCoords(location);
            const businesses = await this.findPlaces(businessType, locationCoords);
            const businessesWithoutWebsite = await this.filterBusinessesWithoutWebsite(businesses);
            
            this.displayResults(businessesWithoutWebsite);
        } catch (error) {
            this.showError('Error al buscar negocios: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }

    getLocationCoords(location) {
        return new Promise((resolve, reject) => {
            geocoder.geocode({ address: location }, (results, status) => {
                if (status === 'OK') {
                    resolve(results[0].geometry.location);
                } else {
                    reject(new Error('No se pudo encontrar la ubicación'));
                }
            });
        });
    }

    findPlaces(businessType, location) {
        return new Promise((resolve, reject) => {
            const request = {
                location: location,
                radius: 50000,
                query: businessType
            };

            service.textSearch(request, (results, status) => {
                if (status === google.maps.places.PlacesServiceStatus.OK) {
                    resolve(results);
                } else {
                    reject(new Error('Error en la búsqueda de lugares'));
                }
            });
        });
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

    getPlaceDetails(placeId) {
        return new Promise((resolve, reject) => {
            const request = {
                placeId: placeId,
                fields: ['name', 'formatted_address', 'website', 'rating', 'formatted_phone_number']
            };

            service.getDetails(request, (place, status) => {
                if (status === google.maps.places.PlacesServiceStatus.OK) {
                    resolve(place);
                } else {
                    reject(new Error('Error obteniendo detalles del lugar'));
                }
            });
        });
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

function initApp() {
    map = new google.maps.Map(document.createElement('div'));
    service = new google.maps.places.PlacesService(map);
    geocoder = new google.maps.Geocoder();
    
    new BusinessSearcher();
}

window.addEventListener('load', () => {
    setTimeout(() => {
        if (typeof google === 'undefined') {
            document.getElementById('results').innerHTML = '<div class="error">Error: No se pudo cargar Google Maps API</div>';
        }
    }, 5000);
});