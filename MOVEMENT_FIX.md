# Arena Racer - Car Movement Fix

## Problem Fixed
The cars were moving **sideways** (sliding laterally) when they should only move in the direction they're facing.

## Solution Implemented
Changed from a **2D velocity vector** system to a **scalar forward speed** system.

### Before (Problematic):
```javascript
// Car could move in ANY direction
this.velocity = new Vector2(x, y);
this.position = this.position.add(this.velocity.multiply(deltaTime));
```

This allowed the car to have velocity components in both X and Y that weren't aligned with the car's rotation, causing sideways sliding.

### After (Fixed):
```javascript
// Car ONLY moves forward/backward along its facing direction
this.speed = 0; // Just a scalar (positive = forward, negative = reverse)
const forwardDir = Vector2.fromAngle(this.rotation);
const velocity = forwardDir.multiply(this.speed);
this.position = this.position.add(velocity.multiply(deltaTime));
```

Now the car:
- ✅ Only has a single `speed` value (forward/backward)
- ✅ Always moves in the direction it's facing
- ✅ NO sideways sliding
- ✅ Steering changes the rotation, which changes the forward direction
- ✅ Works like a real car or tank in top-down view

## Key Changes Made:

1. **Car Constructor**: Changed `this.velocity` → `this.speed` (scalar)

2. **Movement**: Velocity is calculated from speed + rotation each frame
   ```javascript
   const forwardDir = Vector2.fromAngle(this.rotation);
   const velocity = forwardDir.multiply(this.speed);
   ```

3. **Acceleration/Braking**: Directly modify `this.speed`
   ```javascript
   if (forward) {
       this.speed += acceleration * deltaTime;
   }
   ```

4. **Steering**: Only changes `this.rotation`, doesn't affect lateral movement
   ```javascript
   // Steering when reversing flips direction (like real cars!)
   const steeringDir = this.speed >= 0 ? -1 : 1;
   this.angularVelocity = steeringDir * steeringPower;
   ```

5. **Collisions**: Updated to work with scalar speed
   ```javascript
   // Bounce reverses speed direction
   this.speed *= -collisionBounce * speedLoss;
   ```

## Result
Cars now move **exactly like the YouTube video reference** - forward/backward only, with rotation-based steering. No more sideways drift!
