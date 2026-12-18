import { system, world } from "@minecraft/server";

const MAX_NEARBY_ENTITIES = 32;
const OBSERVATION_RADIUS = 16;

function roundCoordinate(value) {
  return Math.round(value * 100) / 100;
}

function getNearbyEntities(player) {
  const entities = player.dimension.getEntities({
    location: player.location,
    maxDistance: OBSERVATION_RADIUS
  });

  return entities
    .filter((entity) => entity.id !== player.id && entity.typeId !== "minecraft:player")
    .slice(0, MAX_NEARBY_ENTITIES)
    .map((entity) => {
      const dx = entity.location.x - player.location.x;
      const dy = entity.location.y - player.location.y;
      const dz = entity.location.z - player.location.z;

      return {
        type_id: entity.typeId,
        distance: roundCoordinate(Math.sqrt(dx * dx + dy * dy + dz * dz))
      };
    });
}

function captureObservation(player) {
  try {
    const location = player.location;

    const observation = {
      protocol_version: "0.1",
      message_id: `spawn-${Date.now()}-${Math.floor(Math.random() * 1000000)}`,
      session_id: "local-bds-observer",
      sent_at: new Date().toISOString(),
      type: "observation",
      payload: {
        dimension: player.dimension.id,
        player_position: {
          x: roundCoordinate(location.x),
          y: roundCoordinate(location.y),
          z: roundCoordinate(location.z)
        },
        nearby_entities: getNearbyEntities(player)
      }
    };

    console.warn(`[Minecraft AI Bridge] ${JSON.stringify(observation)}`);
  } catch (error) {
    console.error(`[Minecraft AI Bridge] Observation failed: ${String(error)}`);
  }
}

world.afterEvents.playerSpawn.subscribe((event) => {
  system.run(() => captureObservation(event.player));
});

console.warn("[Minecraft AI Bridge] Observer loaded. Read-only mode is active.");
