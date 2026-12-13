<template>
  <section class="front-office">
    <div class="dashboard-header">
      <div>
        <h1>Front Office</h1>
        <p>Hotel operations overview and room occupancy summary.</p>
      </div>

      <button
        class="refresh-button"
        @click="fetchSummary(true)"
        :disabled="loading"
      >
        {{ loading ? 'Refreshing...' : 'Refresh Data' }}
      </button>
    </div>

    <div v-if="loading && !summary" class="status-message">
      Loading hotel summary...
    </div>

    <div v-else-if="error && !summary" class="error-message">
      <strong>Unable to load dashboard data.</strong>
      <p>{{ error }}</p>
      <button class="retry-button" @click="fetchSummary">Try Again</button>
    </div>

    <div v-else-if="summary" class="dashboard-content">
      <p v-if="loading" class="refresh-message">Refreshing dashboard data...</p>

      <p v-if="successMessage" class="success-message">
        {{ successMessage }}
      </p>

      <div v-if="error" class="error-message refresh-error">
        <strong>Unable to refresh dashboard data.</strong>
        <p>{{ error }}</p>
        <button class="retry-button" @click="fetchSummary">Try Again</button>
      </div>

      <div class="summary-grid">
        <article class="summary-card">
          <div class="card-label">Total Rooms</div>
          <div class="card-value">{{ summary.totalRooms }}</div>
          <div class="card-description">All hotel rooms</div>
        </article>

        <article class="summary-card available">
          <div class="card-label">Available Rooms</div>
          <div class="card-value">{{ summary.availableRooms }}</div>
          <div class="card-description">Ready for occupancy</div>
        </article>

        <article class="summary-card occupied">
          <div class="card-label">Occupied Rooms</div>
          <div class="card-value">{{ summary.occupiedRooms }}</div>
          <div class="card-description">Currently occupied</div>
        </article>

        <article class="summary-card guests">
          <div class="card-label">Guests In-House</div>
          <div class="card-value">{{ summary.inHouseGuests }}</div>
          <div class="card-description">Currently staying</div>
        </article>

        <article class="summary-card reserved">
          <div class="card-label">Reserved Rooms</div>
          <div class="card-value">{{ summary.reservedRooms }}</div>
          <div class="card-description">Reserved room count</div>
        </article>

        <article class="summary-card cleaning">
          <div class="card-label">Cleaning Rooms</div>
          <div class="card-value">{{ summary.cleaningRooms }}</div>
          <div class="card-description">Under cleaning</div>
        </article>

        <article class="summary-card maintenance">
          <div class="card-label">Maintenance Rooms</div>
          <div class="card-value">{{ summary.maintenanceRooms }}</div>
          <div class="card-description">Under maintenance</div>
        </article>

        <article class="summary-card out-of-order">
          <div class="card-label">Out of Order</div>
          <div class="card-value">{{ summary.outOfOrderRooms }}</div>
          <div class="card-description">Unavailable for use</div>
        </article>
      </div>

      <div class="occupancy-panel">
        <div class="occupancy-heading">
          <div>
            <h2>Room Occupancy</h2>
            <p>Current room occupancy overview</p>
          </div>
        </div>

        <div class="occupancy-content">
          <div
            class="occupancy-chart"
            :style="{
              background: `conic-gradient(
          ${roomStatusData
            .map((room, index) => {
              const total = summary.totalRooms || 1;

              const previous = roomStatusData
                .slice(0, index)
                .reduce((sum, item) => sum + item.value, 0);

              const current = previous + room.value;

              return `${room.color} ${(previous / total) * 100}% ${(current / total) * 100}%`;
            })
            .join(', ')}
        )`,
            }"
          >
            <div class="occupancy-chart-center">
              <strong>{{ occupancyPercentage }}%</strong>
              <span>Occupied</span>
            </div>
          </div>

          <div class="occupancy-legend">
            <div
              v-for="room in roomStatusData"
              :key="room.label"
              class="legend-item"
            >
              <span
                class="legend-color"
                :style="{ backgroundColor: room.color }"
              ></span>

              <span>{{ room.label }}</span>
              <strong>{{ room.value }}</strong>
            </div>

            <div class="legend-total">
              <span>Total Rooms</span>
              <strong>{{ summary.totalRooms }}</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="operations-panel">
        <h2>Today's Operations</h2>

        <div class="operations-grid">
          <div class="operation-item">
            <span>Today's Arrivals</span>
            <strong>{{ summary.todaysArrivals }}</strong>
          </div>

          <div class="operation-item">
            <span>Today's Departures</span>
            <strong>{{ summary.todaysDepartures }}</strong>
          </div>
        </div>
      </div>

      <!-- OPERATIONAL ALERTS -->
      <div class="alerts-panel">
        <div class="alerts-heading">
          <div>
            <h2>Operational Alerts</h2>
            <p>Items requiring front office attention</p>
          </div>

          <span v-if="operationalAlerts.length" class="alert-count">
            {{ operationalAlerts.length }}
          </span>
        </div>

        <div v-if="operationalAlerts.length" class="alert-list">
          <article
            v-for="alert in operationalAlerts"
            :key="alert.id"
            :class="['alert-item', alert.level]"
          >
            <div class="alert-content">
              <strong>{{ alert.title }}</strong>
              <p>{{ alert.message }}</p>
            </div>

            <span class="alert-label">{{ alert.label }}</span>
          </article>
        </div>

        <p v-else class="no-alerts">No operational alerts at the moment.</p>
      </div>

      <p class="last-updated">Last updated: {{ lastUpdated }}</p>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import api from '../../services/api';

const summary = ref(null);
const loading = ref(false);
const error = ref('');
const successMessage = ref('');
const lastUpdated = ref('Not yet updated');

const occupancyPercentage = computed(() => {
  if (!summary.value || summary.value.totalRooms === 0) {
    return 0;
  }

  return Math.round(
    (summary.value.occupiedRooms / summary.value.totalRooms) * 100,
  );
});

const roomStatusData = computed(() => {
  if (!summary.value) return [];

  return [
    {
      label: 'Occupied',
      value: summary.value.occupiedRooms,
      color: '#2563eb',
    },
    {
      label: 'Available',
      value: summary.value.availableRooms,
      color: '#16a34a',
    },
    {
      label: 'Reserved',
      value: summary.value.reservedRooms,
      color: '#f59e0b',
    },
    {
      label: 'Cleaning',
      value: summary.value.cleaningRooms,
      color: '#8b5cf6',
    },
    {
      label: 'Maintenance',
      value: summary.value.maintenanceRooms,
      color: '#f97316',
    },
    {
      label: 'Out of Order',
      value: summary.value.outOfOrderRooms,
      color: '#dc2626',
    },
  ];
});

// OPERATIONAL ALERTS
const operationalAlerts = computed(() => {
  if (!summary.value) return [];

  const alerts = [];

  const arrivals = Number(summary.value.todaysArrivals || 0);
  const departures = Number(summary.value.todaysDepartures || 0);
  const cleaning = Number(summary.value.cleaningRooms || 0);
  const maintenance = Number(summary.value.maintenanceRooms || 0);
  const outOfOrder = Number(summary.value.outOfOrderRooms || 0);

  // Today's confirmed arrivals
  if (arrivals > 0) {
    alerts.push({
      id: 'arrivals',
      level: 'info',
      label: 'Information',
      title: "Today's Arrivals",
      message: `${arrivals} confirmed reservation(s) scheduled to arrive today.`,
    });
  }

  // Today's expected departures
  if (departures > 0) {
    alerts.push({
      id: 'departures',
      level: 'info',
      label: 'Information',
      title: "Today's Departures",
      message: `${departures} stay(s) scheduled to check out today.`,
    });
  }

  // Rooms currently being cleaned
  if (cleaning > 0) {
    alerts.push({
      id: 'cleaning',
      level: 'warning',
      label: 'Attention',
      title: 'Cleaning Rooms',
      message: `${cleaning} room(s) currently being cleaned. Confirm room readiness before assigning.`,
    });
  }

  // Rooms under maintenance
  if (maintenance > 0) {
    alerts.push({
      id: 'maintenance',
      level: 'warning',
      label: 'Attention',
      title: 'Maintenance Rooms',
      message: `${maintenance} room(s) under maintenance. Follow up on maintenance work.`,
    });
  }

  // Rooms unavailable for use
  if (outOfOrder > 0) {
    alerts.push({
      id: 'out-of-order',
      level: 'danger',
      label: 'High Priority',
      title: 'Out of Order Rooms',
      message: `${outOfOrder} room(s) are unavailable for guest occupancy.`,
    });
  }

  return alerts;
});

async function fetchSummary(manualRefresh = false) {
  // Prevent overlapping API requests
  if (loading.value) return;

  loading.value = true;
  error.value = '';
  successMessage.value = '';

  try {
    const response = await api.get('/front-office/summary');

    summary.value = response.data;
    lastUpdated.value = new Date().toLocaleString();

    if (manualRefresh) {
      successMessage.value = 'Dashboard data refreshed successfully.';
    }
  } catch (err) {
    error.value =
      err.response?.data?.message ||
      err.message ||
      'An unexpected error occurred.';
  } finally {
    loading.value = false;
  }
}

onMounted(fetchSummary);
</script>

<style scoped>
.front-office {
  width: 100%;
}

.dashboard-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 28px;
}

.dashboard-header h1 {
  margin-bottom: 8px;
}

.dashboard-header p {
  margin: 0;
}

.refresh-button,
.retry-button {
  border: none;
  border-radius: 8px;
  padding: 11px 18px;
  background: #2563eb;
  color: #ffffff;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.refresh-button:hover,
.retry-button:hover {
  background: #1d4ed8;
}

.refresh-button:disabled {
  opacity: 0.65;
  cursor: wait;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

.summary-card {
  min-height: 145px;
  padding: 22px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  border-top: 4px solid #64748b;
  box-shadow: 0 2px 5px rgb(15 23 42 / 4%);
}

.summary-card.available {
  border-top-color: #16a34a;
}

.summary-card.occupied {
  border-top-color: #2563eb;
}

.summary-card.guests {
  border-top-color: #7c3aed;
}

.summary-card.reserved {
  border-top-color: #0891b2;
}

.summary-card.cleaning {
  border-top-color: #d97706;
}

.summary-card.maintenance {
  border-top-color: #ea580c;
}

.summary-card.out-of-order {
  border-top-color: #dc2626;
}

.card-label {
  color: #64748b;
  font-size: 14px;
  font-weight: 600;
}

.card-value {
  margin: 14px 0 8px;
  color: #0f172a;
  font-size: 32px;
  font-weight: 700;
}

.card-description {
  color: #94a3b8;
  font-size: 12px;
}

.operations-panel {
  margin-top: 28px;
  padding: 24px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}

.operations-panel h2 {
  margin: 0 0 22px;
  color: #0f172a;
  font-size: 19px;
}

.operations-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.operation-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px;
  background: #f8fafc;
  border-radius: 8px;
}

.operation-item span {
  color: #475569;
}

.operation-item strong {
  color: #0f172a;
  font-size: 25px;
}

.status-message,
.error-message {
  padding: 24px;
  background: #ffffff;
  border-radius: 10px;
}

.error-message {
  border: 1px solid #fecaca;
  color: #b91c1c;
}

.error-message p {
  margin: 10px 0 18px;
}

.refresh-message {
  margin: 0 0 18px;
  color: #2563eb;
  font-size: 13px;
  font-weight: 600;
}

.success-message {
  margin: 0 0 18px;
  padding: 12px 16px;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 8px;
  color: #15803d;
  font-size: 13px;
  font-weight: 600;
}

.refresh-error {
  margin-bottom: 20px;
}

.last-updated {
  margin-top: 20px !important;
  font-size: 12px;
}

/* ================= OPERATIONAL ALERTS ================= */

.alerts-panel {
  margin-top: 28px;
  padding: 24px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}

.alerts-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22px;
}

.alerts-heading h2 {
  margin: 0 0 8px;
  color: #0f172a;
  font-size: 19px;
}

.alerts-heading p {
  margin: 0;
  color: #64748b;
  font-size: 14px;
}

.alert-count {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  background: #e2e8f0;
  border-radius: 20px;
  color: #334155;
  font-size: 13px;
  font-weight: 700;
}

.alert-list {
  display: grid;
  gap: 12px;
}

.alert-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px;
  border: 1px solid #e2e8f0;
  border-left: 4px solid #64748b;
  border-radius: 8px;
  background: #f8fafc;
}

.alert-item.info {
  border-left-color: #2563eb;
}

.alert-item.warning {
  border-left-color: #f59e0b;
}

.alert-item.danger {
  border-left-color: #dc2626;
}

.alert-content strong {
  color: #0f172a;
  font-size: 14px;
}

.alert-content p {
  margin: 6px 0 0;
  color: #64748b;
  font-size: 13px;
  line-height: 1.5;
}

.alert-label {
  flex-shrink: 0;
  color: #475569;
  font-size: 12px;
  font-weight: 600;
}

.no-alerts {
  margin: 0;
  padding: 18px;
  background: #f0fdf4;
  border-radius: 8px;
  color: #15803d;
  font-size: 14px;
  font-weight: 600;
}

@media (max-width: 1100px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.occupancy-panel {
  margin-top: 28px;
  padding: 24px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}

.occupancy-heading h2 {
  margin: 0 0 8px;
  color: #0f172a;
  font-size: 19px;
}

.occupancy-heading p {
  margin: 0;
  color: #64748b;
  font-size: 14px;
}

.occupancy-content {
  display: flex;
  align-items: center;
  gap: 50px;
  margin-top: 28px;
  padding: 10px;
}

.occupancy-chart {
  width: 190px;
  height: 190px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
}

.occupancy-chart-center {
  width: 135px;
  height: 135px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #ffffff;
  border-radius: 50%;
}

.occupancy-chart-center strong {
  color: #0f172a;
  font-size: 32px;
}

.occupancy-chart-center span {
  margin-top: 4px;
  color: #64748b;
  font-size: 13px;
}

.occupancy-legend {
  width: 100%;
  max-width: 350px;
}

.legend-item,
.legend-total {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 0;
}

.legend-item span:nth-child(2),
.legend-total span {
  flex: 1;
  color: #475569;
  font-size: 14px;
}

.legend-item strong,
.legend-total strong {
  color: #0f172a;
  font-size: 16px;
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 3px;
}

.legend-total {
  margin-top: 8px;
  border-top: 1px solid #e2e8f0;
  font-weight: 700;
}

@media (max-width: 600px) {
  .dashboard-header {
    align-items: flex-start;
    flex-direction: column;

    .alert-item {
      align-items: flex-start;
      flex-direction: column;
    }
  }

  .summary-grid,
  .operations-grid {
    grid-template-columns: 1fr;
  }

  .occupancy-content {
    flex-direction: column;
    align-items: flex-start;
    gap: 24px;
  }
}
</style>
