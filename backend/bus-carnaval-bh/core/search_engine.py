import numpy as np
import pandas as pd
from services.data_manager import data_manager
from utils.geo import haversine_np

def filter_inactive_points_logic(df_points):
    """
    Core logic to filter out inactive stops (blockades).
    """
    inactive_points = data_manager.inactive_points
    if df_points.empty or not inactive_points:
        return df_points
    
    indices_to_remove = []
    
    for idx, row in df_points.iterrows():
        p_lat, p_lon = row['stop_lat'], row['stop_lon']
        for inat_lat, inat_lon in inactive_points:
            # Rough filter (~50m box) for performance optimization
            if abs(p_lat - inat_lat) < 0.0005 and abs(p_lon - inat_lon) < 0.0005:
                # Fine filter (Haversine)
                dist = haversine_np(p_lat, p_lon, inat_lat, inat_lon)
                if dist < 40:
                    indices_to_remove.append(idx)
                    break
    
    return df_points.drop(indices_to_remove)

def process_route_search(lat_orig, lon_orig, lat_dest, lon_dest, radius):
    """
    Executes spatial scanning and transportation data cross-referencing.
    """
    
    # Access in-memory data (Singleton)
    stops = data_manager.stops
    stop_times = data_manager.stop_times
    trips = data_manager.trips
    routes = data_manager.routes

    # 1. Copy dataframe and calculate distances for all points
    df_stops = stops.copy()
    df_stops['dist_orig'] = haversine_np(lat_orig, lon_orig, df_stops['stop_lat'], df_stops['stop_lon'])
    df_stops['dist_dest'] = haversine_np(lat_dest, lon_dest, df_stops['stop_lat'], df_stops['stop_lon'])
    
    # Filter by max radius
    stops_origin_raw = df_stops[df_stops['dist_orig'] <= radius]
    stops_dest_raw = df_stops[df_stops['dist_dest'] <= radius]

    # 2. Filter Inactive (Carnival blockades)
    stops_origin_valid = filter_inactive_points_logic(stops_origin_raw)
    stops_dest_valid = filter_inactive_points_logic(stops_dest_raw)

    if stops_origin_valid.empty:
        return {"status": "warning", "msg": "No active stops found near origin."}
    if stops_dest_valid.empty:
        return {"status": "warning", "msg": "No active stops found near destination."}

    # 3. Line Crossing (Intersection Logic)
    # Get trip IDs passing through these stops
    trips_origin = stop_times[stop_times['stop_id'].isin(stops_origin_valid['stop_id'])]['trip_id'].unique()
    routes_origin = trips[trips['trip_id'].isin(trips_origin)]['route_id'].unique()
    
    trips_dest = stop_times[stop_times['stop_id'].isin(stops_dest_valid['stop_id'])]['trip_id'].unique()
    routes_dest = trips[trips['trip_id'].isin(trips_dest)]['route_id'].unique()
    
    # Intersection: Which routes exist in both lists?
    common_route_ids = np.intersect1d(routes_origin, routes_dest)

    if len(common_route_ids) == 0:
        return {"status": "no_direct", "msg": "No direct bus found. Try increasing the radius."}

    # 4. Refine Suggested Points (AVOID THE BLUE BLOB)
    # Filter stops serving the found lines
    common_trips = trips[trips['route_id'].isin(common_route_ids)]['trip_id'].unique()
    valid_stop_ids = stop_times[stop_times['trip_id'].isin(common_trips)]['stop_id'].unique()
    
    # Select top 5 closest stops serving these lines
    suggestion_origin = stops_origin_valid[stops_origin_valid['stop_id'].isin(valid_stop_ids)].sort_values('dist_orig').head(5)
    suggestion_dest = stops_dest_valid[stops_dest_valid['stop_id'].isin(valid_stop_ids)].sort_values('dist_dest').head(5)

    # 5. Format Final Result
    lines_info = routes[routes['route_id'].isin(common_route_ids)][['route_short_name', 'route_long_name']]
    
    return {
        "status": "success",
        "qty": len(lines_info),
        "lines": lines_info.to_dict(orient='records'),
        "suggested_points": {
            "origin": suggestion_origin[['stop_name', 'stop_lat', 'stop_lon', 'dist_orig']].to_dict(orient='records'),
            "destination": suggestion_dest[['stop_name', 'stop_lat', 'stop_lon', 'dist_dest']].to_dict(orient='records')
        }
    }