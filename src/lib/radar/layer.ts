import type { ImageLayer } from '#lib/map/layer.ts';
import type { CustomLayerInterface, CustomRenderMethodInput, Map } from 'maplibre-gl';
import { createColorTable, MIN_DBZ, toPixelValue } from './colors';
import { FORECAST_BOUNDS, IMAGE_BOUNDS, IMAGE_SIZE, type RadarImage } from './images';
import { utmToMercator } from './projection';

const MESH_SIZE = 48;
const OPACITY = 0.8;
/** Left, top, width and height of the radar images inside the area of the forecast */
const RADAR_AREA = getRadarArea();

const VERTEX_SHADER = `#version 300 es
in vec2 position;
in vec2 imagePosition;
uniform mat4 matrix;
out vec2 uv;

void main() {
	uv = imagePosition;
	gl_Position = matrix * vec4(position, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
precision highp sampler2DArray;

uniform sampler2DArray images;
uniform sampler2D colors;
uniform int image;
uniform vec4 area;
uniform float threshold;
uniform float opacity;
in vec2 uv;
out vec4 color;

void main() {
	vec2 position = (uv - area.xy) / area.zw;
	if (any(lessThan(position, vec2(0.0))) || any(greaterThan(position, vec2(1.0)))) discard;
	float value = texture(images, vec3(position, float(image))).r;
	if (value < threshold) discard;
	vec3 rain = texelFetch(colors, ivec2(int(value * 255.0 + 0.5), 0), 0).rgb;
	color = vec4(rain * opacity, opacity);
}`;

const UNIFORMS = ['matrix', 'images', 'colors', 'image', 'area', 'threshold', 'opacity'] as const;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
	const shader = gl.createShader(type)!;
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader error');
	}
	return shader;
}

/** Map layer that draws the original pixels of one radar image */
export class RadarLayer implements CustomLayerInterface, ImageLayer<RadarImage> {
	readonly id = 'radar';
	readonly type = 'custom';
	readonly renderingMode = '2d';

	private map?: Map;
	private program: WebGLProgram | null = null;
	private vertexArray: WebGLVertexArrayObject | null = null;
	private vertexBuffer: WebGLBuffer | null = null;
	private imagesTexture: WebGLTexture | null = null;
	private colorsTexture: WebGLTexture | null = null;
	private uniforms: Partial<Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>> = {};
	private images: RadarImage[] = [];
	private mustUpload = false;
	private isDark = false;
	private mustUploadColors = false;
	private index = 0;

	addTo(map: Map, beforeId: string) {
		map.addLayer(this, beforeId);
	}

	setImages(images: RadarImage[]) {
		this.images = images;
		this.mustUpload = true;
		this.map?.triggerRepaint();
	}

	setDark(isDark: boolean) {
		this.isDark = isDark;
		this.mustUploadColors = true;
		this.map?.triggerRepaint();
	}

	setIndex(index: number) {
		this.index = index;
		this.map?.triggerRepaint();
	}

	onAdd(map: Map, context: WebGLRenderingContext | WebGL2RenderingContext) {
		const gl = context as WebGL2RenderingContext;
		this.map = map;
		this.mustUpload = true;

		const program = gl.createProgram();
		gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER));
		gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
		gl.linkProgram(program);
		this.program = program;
		for (const name of UNIFORMS) this.uniforms[name] = gl.getUniformLocation(program, name);

		this.vertexArray = gl.createVertexArray();
		this.vertexBuffer = gl.createBuffer();
		gl.bindVertexArray(this.vertexArray);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
		gl.bufferData(gl.ARRAY_BUFFER, createMesh(), gl.STATIC_DRAW);
		['position', 'imagePosition'].forEach((name, index) => {
			const location = gl.getAttribLocation(program, name);
			gl.enableVertexAttribArray(location);
			gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 16, index * 8);
		});
		gl.bindVertexArray(null);

		this.imagesTexture = gl.createTexture();
		this.colorsTexture = gl.createTexture();
		this.mustUploadColors = true;
	}

	onRemove(_: Map, context: WebGLRenderingContext | WebGL2RenderingContext) {
		const gl = context as WebGL2RenderingContext;
		gl.deleteTexture(this.imagesTexture);
		gl.deleteTexture(this.colorsTexture);
		gl.deleteBuffer(this.vertexBuffer);
		gl.deleteVertexArray(this.vertexArray);
		gl.deleteProgram(this.program);
		this.map = undefined;
	}

	render(
		context: WebGLRenderingContext | WebGL2RenderingContext,
		{ defaultProjectionData }: CustomRenderMethodInput
	) {
		if (this.images.length === 0) return;

		const gl = context as WebGL2RenderingContext;
		if (this.mustUpload) this.uploadImages(gl);
		if (this.mustUploadColors) this.uploadColors(gl);

		gl.useProgram(this.program);
		gl.uniformMatrix4fv(
			this.uniforms.matrix ?? null,
			false,
			new Float32Array(defaultProjectionData.mainMatrix)
		);
		gl.uniform1i(this.uniforms.images ?? null, 0);
		gl.uniform1i(this.uniforms.colors ?? null, 1);
		const index = Math.min(this.index, this.images.length - 1);
		gl.uniform1i(this.uniforms.image ?? null, index);
		const area = this.images[index].isForecast ? [0, 0, 1, 1] : RADAR_AREA;
		gl.uniform4fv(this.uniforms.area ?? null, area);
		gl.uniform1f(this.uniforms.threshold ?? null, toPixelValue(MIN_DBZ) / 255);
		gl.uniform1f(this.uniforms.opacity ?? null, OPACITY);

		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.imagesTexture);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, this.colorsTexture);

		gl.disable(gl.DEPTH_TEST);
		gl.disable(gl.CULL_FACE);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.bindVertexArray(this.vertexArray);
		gl.drawArrays(gl.TRIANGLES, 0, MESH_SIZE * MESH_SIZE * 6);
		gl.bindVertexArray(null);
	}

	private uploadColors(gl: WebGL2RenderingContext) {
		this.mustUploadColors = false;
		const table = createColorTable(this.isDark);
		resetPixelStorage(gl);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, this.colorsTexture);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, table);
		setTextureParameters(gl, gl.TEXTURE_2D);
	}

	private uploadImages(gl: WebGL2RenderingContext) {
		this.mustUpload = false;
		const length = IMAGE_SIZE * IMAGE_SIZE;
		const values = new Uint8Array(length * this.images.length);
		this.images.forEach((image, index) => values.set(image.values, index * length));

		resetPixelStorage(gl);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.imagesTexture);
		gl.texImage3D(
			gl.TEXTURE_2D_ARRAY,
			0,
			gl.R8,
			IMAGE_SIZE,
			IMAGE_SIZE,
			this.images.length,
			0,
			gl.RED,
			gl.UNSIGNED_BYTE,
			values
		);
		setTextureParameters(gl, gl.TEXTURE_2D_ARRAY);
	}
}

/** Reset the settings that MapLibre changes for its own textures */
function resetPixelStorage(gl: WebGL2RenderingContext) {
	gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
}

function setTextureParameters(gl: WebGL2RenderingContext, target: number) {
	gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
	gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
	gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

function getRadarArea(): number[] {
	const [left, bottom, right, top] = FORECAST_BOUNDS;
	const [radarLeft, radarBottom, radarRight, radarTop] = IMAGE_BOUNDS;
	return [
		(radarLeft - left) / (right - left),
		(top - radarTop) / (top - bottom),
		(radarRight - radarLeft) / (right - left),
		(radarTop - radarBottom) / (top - bottom)
	];
}

/** Create triangles with map and image coordinates. Small cells follow the curves of the projection. */
function createMesh(): Float32Array {
	const [left, bottom, right, top] = FORECAST_BOUNDS;
	const corners = [
		[0, 0],
		[1, 0],
		[0, 1],
		[0, 1],
		[1, 0],
		[1, 1]
	];
	const vertices: number[] = [];
	for (let row = 0; row < MESH_SIZE; row++) {
		for (let column = 0; column < MESH_SIZE; column++) {
			for (const [x, y] of corners) {
				const u = (column + x) / MESH_SIZE;
				const v = (row + y) / MESH_SIZE;
				vertices.push(...utmToMercator(left + (right - left) * u, top - (top - bottom) * v), u, v);
			}
		}
	}
	return new Float32Array(vertices);
}
