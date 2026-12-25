"""A small perspective camera: position + yaw in 3D, pitch and roll in 2D."""
import math
from config import WIDTH, HEIGHT

NEAR = 0.3


class Camera:
    def __init__(self, x, y, z, yaw=0.0, pitch=0.0, roll=0.0, focal=640.0):
        self.x, self.y, self.z = x, y, z
        self.cos, self.sin = math.cos(yaw), math.sin(yaw)
        self.yaw, self.roll, self.focal = yaw, roll, focal
        self.horizon = HEIGHT * 0.45 + pitch      # pitch in pixels, + looks up

    def view(self, x, z):
        """World ground position -> (sideways, depth) from the camera."""
        dx, dz = x - self.x, z - self.z
        return dx * self.cos - dz * self.sin, dx * self.sin + dz * self.cos

    def screen(self, vx, y, depth):
        s = self.focal / depth
        return WIDTH / 2 + vx * s, self.horizon + (self.y - y) * s

    def ground_poly(self, points):
        """Project a polygon lying on the ground, clipped in front of the lens."""
        v = [self.view(*p) for p in points]
        out = []
        for a, b in zip(v, v[1:] + v[:1]):
            if a[1] >= NEAR:
                out.append(a)
            if (a[1] >= NEAR) != (b[1] >= NEAR):
                k = (NEAR - a[1]) / (b[1] - a[1])
                out.append((a[0] + (b[0] - a[0]) * k, NEAR))
        return [self.screen(vx, 0, d) for vx, d in out]
